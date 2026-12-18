package expo.modules.fileaccess

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.media.MediaScannerConnection
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.os.ParcelFileDescriptor
import android.provider.OpenableColumns
import android.provider.Settings
import android.webkit.MimeTypeMap
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

private const val MAX_DEPTH = 12
private const val MAX_FILES = 5000

private val EXTENSIONS_BY_TYPE = mapOf(
  "application/pdf" to "pdf",
  "application/epub+zip" to "epub",
  "text/plain" to "txt",
  "text/markdown" to "md",
  "text/x-markdown" to "md",
  "application/msword" to "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document" to "docx"
)

class FileAccessModule : Module() {
  private val context
    get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("FileAccess")

    Function("hasAccess") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        Environment.isExternalStorageManager()
      } else {
        context.checkSelfPermission(Manifest.permission.READ_EXTERNAL_STORAGE) ==
          PackageManager.PERMISSION_GRANTED
      }
    }

    // Opens the system screen with the "All files access" switch. Returns false below
    // Android 11, where the permission is requested with an ordinary dialog instead.
    Function("openAccessSettings") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
        return@Function false
      }
      fun open(intent: Intent) = context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      try {
        open(
          Intent(
            Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION,
            Uri.parse("package:${context.packageName}")
          )
        )
      } catch (_: Exception) {
        // Some manufacturers only ship the screen that lists all apps.
        open(Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION))
      }
      true
    }

    // Copies a file another app asked us to open ("Open with") into the cache. A content://
    // uri often says nothing about the file name, and access to it is only temporary.
    AsyncFunction("copyToCache") { source: String ->
      val uri = Uri.parse(source)
      val resolver = context.contentResolver

      var name: String? = null
      if (uri.scheme == "content") {
        resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
          if (it.moveToFirst() && !it.isNull(0)) name = it.getString(0)
        }
      }
      var safeName = (name ?: uri.lastPathSegment ?: "").substringAfterLast('/')
      if (safeName.isBlank() || safeName == "." || safeName == "..") safeName = "Document"

      val known = EXTENSIONS_BY_TYPE.values.toSet()
      if (safeName.substringAfterLast('.', "").lowercase() !in known) {
        val type = resolver.getType(uri)
          ?: MimeTypeMap.getSingleton()
            .getMimeTypeFromExtension(MimeTypeMap.getFileExtensionFromUrl(source))
        EXTENSIONS_BY_TYPE[type]?.let { safeName += ".$it" }
      }

      val dir = File(context.cacheDir, "incoming")
      dir.deleteRecursively()
      dir.mkdirs()
      val target = File(dir, "file")
      val input = resolver.openInputStream(uri) ?: throw java.io.IOException("Cannot read $source")
      input.use { from -> target.outputStream().use { to -> from.copyTo(to) } }

      mapOf(
        "uri" to Uri.fromFile(target).toString(),
        "name" to safeName,
        "size" to target.length().toDouble()
      )
    }

    // Renames a file in place. Fails if the name is not usable or the target already exists.
    AsyncFunction("renameFile") { source: String, newName: String ->
      val file = File(requireNotNull(Uri.parse(source).path))
      val name = newName.trim()
      if (name.isEmpty() || name.startsWith(".") || name.contains('/') || name.contains('\u0000')) {
        throw java.io.IOException("Invalid name")
      }
      if (!file.isFile) throw java.io.IOException("File not found")
      val target = File(file.parentFile, name)
      if (target.exists()) throw java.io.IOException("A file with this name already exists")
      if (!file.renameTo(target)) throw java.io.IOException("Could not rename the file")
      MediaScannerConnection.scanFile(
        context,
        arrayOf(file.absolutePath, target.absolutePath),
        null,
        null
      )
      mapOf(
        "uri" to Uri.fromFile(target).toString(),
        "name" to target.name,
        "size" to target.length().toDouble()
      )
    }

    // Draws the first page of a PDF to a JPEG. Returns false if the file cannot be drawn.
    AsyncFunction("renderPdfCover") { source: String, target: String, width: Int ->
      try {
        val path = requireNotNull(Uri.parse(source).path)
        ParcelFileDescriptor.open(File(path), ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
          PdfRenderer(fd).use { renderer ->
            if (renderer.pageCount == 0) return@AsyncFunction false
            renderer.openPage(0).use { page ->
              val height = (width.toLong() * page.height / page.width).toInt().coerceAtLeast(1)
              val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
              bitmap.eraseColor(Color.WHITE)
              page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
              val out = File(requireNotNull(Uri.parse(target).path))
              out.parentFile?.mkdirs()
              out.outputStream().use { bitmap.compress(Bitmap.CompressFormat.JPEG, 85, it) }
              bitmap.recycle()
            }
          }
        }
        true
      } catch (e: Exception) {
        android.util.Log.w("FileAccess", "renderPdfCover failed", e)
        false
      }
    }

    // Runs off the JS thread: walking the whole storage can take a while.
    AsyncFunction("findFiles") { extensions: List<String> ->
      val wanted = extensions.toSet()
      val root = Environment.getExternalStorageDirectory()
      val privateDir = File(root, "Android")

      root.walkTopDown()
        .maxDepth(MAX_DEPTH)
        .onEnter { dir -> dir == root || (dir != privateDir && !dir.name.startsWith(".")) }
        .filter { file ->
          file.isFile && !file.name.startsWith(".") && file.extension.lowercase() in wanted
        }
        .take(MAX_FILES)
        .map { file ->
          mapOf(
            "uri" to Uri.fromFile(file).toString(),
            "name" to file.name,
            "size" to file.length().toDouble()
          )
        }
        .toList()
    }
  }
}
