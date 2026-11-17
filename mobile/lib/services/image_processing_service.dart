import 'package:camera/camera.dart';
import 'package:image/image.dart' as img;

class ImageProcessingService {
  static img.Image convertCameraImageToImage(
    CameraImage cameraImage, {
    int? sensorOrientation,
  }) {
    final width = cameraImage.width;
    final height = cameraImage.height;

    if (width <= 0 || height <= 0) {
      throw Exception('Invalid camera image dimensions.');
    }

    late final img.Image image;

    switch (cameraImage.format.group) {
      case ImageFormatGroup.yuv420:
        image = _convertYuv420(cameraImage);
        break;

      case ImageFormatGroup.bgra8888:
        image = _convertBgra8888(cameraImage);
        break;

      default:
        throw Exception(
          'Unsupported camera image format: '
          '${cameraImage.format.group}',
        );
    }

    final orientation = sensorOrientation;

    if (orientation == null || orientation == 0) {
      return image;
    }

    return img.copyRotate(image, angle: orientation);
  }

  static img.Image _convertBgra8888(CameraImage cameraImage) {
    final width = cameraImage.width;
    final height = cameraImage.height;
    final planes = cameraImage.planes;

    if (planes.isEmpty) {
      throw Exception('BGRA8888 camera image has no planes.');
    }

    final plane = planes[0];
    final bytes = plane.bytes;
    final rowStride = plane.bytesPerRow;
    final pixelStride = plane.bytesPerPixel ?? 4;

    if (pixelStride < 4) {
      throw Exception('Invalid BGRA8888 pixel stride: $pixelStride');
    }

    final image = img.Image(width: width, height: height);

    for (int y = 0; y < height; y++) {
      final rowOffset = y * rowStride;

      for (int x = 0; x < width; x++) {
        final index = rowOffset + x * pixelStride;

        if (index + 2 >= bytes.length) {
          throw Exception('BGRA8888 camera image buffer is incomplete.');
        }

        final b = bytes[index];
        final g = bytes[index + 1];
        final r = bytes[index + 2];

        image.setPixelRgb(x, y, r, g, b);
      }
    }

    return image;
  }

  static img.Image _convertYuv420(CameraImage cameraImage) {
    final width = cameraImage.width;
    final height = cameraImage.height;

    final planes = cameraImage.planes;
    if (planes.length < 3) {
      throw Exception('YUV420 camera image must contain 3 planes.');
    }

    final yPlane = planes[0];
    final uPlane = planes[1];
    final vPlane = planes[2];

    final yBytes = yPlane.bytes;
    final uBytes = uPlane.bytes;
    final vBytes = vPlane.bytes;

    final yRowStride = yPlane.bytesPerRow;
    final uRowStride = uPlane.bytesPerRow;
    final vRowStride = vPlane.bytesPerRow;

    final uPixelStride = uPlane.bytesPerPixel ?? 1;
    final vPixelStride = vPlane.bytesPerPixel ?? 1;

    final image = img.Image(width: width, height: height);

    // Process two horizontal pixels at a time.
    // Adjacent pixels share the same U and V values.
    for (int y = 0; y < height; y++) {
      final yRowOffset = y * yRowStride;
      final uvRow = y >> 1;

      final uRowOffset = uvRow * uRowStride;
      final vRowOffset = uvRow * vRowStride;

      for (int x = 0; x < width; x += 2) {
        final uvColumn = x >> 1;

        final uIndex = uRowOffset + uvColumn * uPixelStride;
        final vIndex = vRowOffset + uvColumn * vPixelStride;

        final u = uBytes[uIndex] - 128;
        final v = vBytes[vIndex] - 128;

        final y0 = yBytes[yRowOffset + x];

        final r0 = _clampByte(y0 + ((359 * v + 128) >> 8));
        final g0 = _clampByte(y0 - ((88 * u + 183 * v + 128) >> 8));
        final b0 = _clampByte(y0 + ((454 * u + 128) >> 8));

        image.setPixelRgb(x, y, r0, g0, b0);

        final x1 = x + 1;

        if (x1 < width) {
          final y1 = yBytes[yRowOffset + x1];

          final r1 = _clampByte(y1 + ((359 * v + 128) >> 8));
          final g1 = _clampByte(y1 - ((88 * u + 183 * v + 128) >> 8));
          final b1 = _clampByte(y1 + ((454 * u + 128) >> 8));

          image.setPixelRgb(x1, y, r1, g1, b1);
        }
      }
    }

    return image;
  }

  static int _clampByte(int value) {
    if (value < 0) return 0;
    if (value > 255) return 255;
    return value;
  }
}
