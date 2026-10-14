import 'package:camera/camera.dart';
import 'package:image/image.dart' as img;

class ImageProcessingService {
  static img.Image convertCameraImageToImage(
    CameraImage cameraImage, {
    int? sensorOrientation,
  }) {
    final format = cameraImage.format.group;

    if (format != ImageFormatGroup.yuv420) {
      throw Exception(
        'Unsupported camera image format: $format',
      );
    }

    final width = cameraImage.width;
    final height = cameraImage.height;

    final yPlane = cameraImage.planes[0];
    final uPlane = cameraImage.planes[1];
    final vPlane = cameraImage.planes[2];

    final yBytes = yPlane.bytes;
    final uBytes = uPlane.bytes;
    final vBytes = vPlane.bytes;

    final yRowStride = yPlane.bytesPerRow;
    final uRowStride = uPlane.bytesPerRow;
    final vRowStride = vPlane.bytesPerRow;

    final uPixelStride =
        uPlane.bytesPerPixel ?? 1;

    final vPixelStride =
        vPlane.bytesPerPixel ?? 1;

    final image = img.Image(
      width: width,
      height: height,
    );

    for (int y = 0; y < height; y++) {
      final yRowOffset =
          y * yRowStride;

      final uvRow = y >> 1;

      final uRowOffset =
          uvRow * uRowStride;

      final vRowOffset =
          uvRow * vRowStride;

      for (int x = 0; x < width; x++) {
        final yIndex =
            yRowOffset + x;

        final uvColumn =
            x >> 1;

        final uIndex =
            uRowOffset +
                uvColumn * uPixelStride;

        final vIndex =
            vRowOffset +
                uvColumn * vPixelStride;

        final yValue =
            yBytes[yIndex];

        final uValue =
            uBytes[uIndex] - 128;

        final vValue =
            vBytes[vIndex] - 128;

        final red =
            yValue +
            1.402 * vValue;

        final green =
            yValue -
            0.344136 * uValue -
            0.714136 * vValue;

        final blue =
            yValue +
            1.772 * uValue;

        final r = red.round().clamp(
          0,
          255,
        );

        final g = green.round().clamp(
          0,
          255,
        );

        final b = blue.round().clamp(
          0,
          255,
        );

        image.setPixelRgb(
          x,
          y,
          r,
          g,
          b,
        );
      }
    }

    // Apply the camera sensor orientation
    // so the YOLO model receives the image
    // in the correct orientation.
    if (sensorOrientation == null ||
        sensorOrientation == 0) {
      return image;
    }

    return img.copyRotate(
      image,
      angle: sensorOrientation,
    );
  }
}