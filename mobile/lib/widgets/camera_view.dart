import 'package:camera/camera.dart';
import 'package:flutter/material.dart';

import '../services/onnx_service.dart';

class CameraView extends StatelessWidget {
  final CameraController controller;
  final List<OnnxDetection> detections;

  const CameraView({
    super.key,
    required this.controller,
    required this.detections,
  });

  @override
  Widget build(BuildContext context) {
    if (!controller.value.isInitialized) {
      return const Center(
        child: CircularProgressIndicator(),
      );
    }

    return LayoutBuilder(
      builder: (context, constraints) {
        final previewSize = controller.value.previewSize;

        if (previewSize == null) {
          return CameraPreview(controller);
        }

        return Stack(
          fit: StackFit.expand,
          children: [
            CameraPreview(controller),

            CustomPaint(
              painter: DetectionBoxPainter(
                detections: detections,
                imageWidth: 640,
                imageHeight: 640,
              ),
            ),
          ],
        );
      },
    );
  }
}

class DetectionBoxPainter extends CustomPainter {
  final List<OnnxDetection> detections;
  final double imageWidth;
  final double imageHeight;

  DetectionBoxPainter({
    required this.detections,
    required this.imageWidth,
    required this.imageHeight,
  });

  @override
  void paint(
    Canvas canvas,
    Size size,
  ) {
    if (detections.isEmpty) {
      return;
    }

    final scaleX = size.width / imageWidth;
    final scaleY = size.height / imageHeight;

    final boxPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3.0;

    for (final detection in detections) {
      boxPaint.color = Colors.red;

      final left =
          detection.x1 * scaleX;
      final top =
          detection.y1 * scaleY;
      final right =
          detection.x2 * scaleX;
      final bottom =
          detection.y2 * scaleY;

      final rect = Rect.fromLTRB(
        left,
        top,
        right,
        bottom,
      );

      canvas.drawRect(
        rect,
        boxPaint,
      );

      final label =
          '${detection.className} '
          '${(detection.confidence * 100).toStringAsFixed(1)}%';

      final textPainter = TextPainter(
        text: TextSpan(
          text: label,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 12,
            fontWeight: FontWeight.bold,
          ),
        ),
        textDirection: TextDirection.ltr,
      );

      textPainter.layout();

      final labelBackground = Rect.fromLTWH(
        left,
        (top - textPainter.height - 4)
            .clamp(0.0, size.height),
        textPainter.width + 8,
        textPainter.height + 4,
      );

      final backgroundPaint = Paint()
        ..color = Colors.red;

      canvas.drawRect(
        labelBackground,
        backgroundPaint,
      );

      textPainter.paint(
        canvas,
        Offset(
          labelBackground.left + 4,
          labelBackground.top + 2,
        ),
      );
    }
  }

  @override
  bool shouldRepaint(
    covariant DetectionBoxPainter oldDelegate,
  ) {
    return oldDelegate.detections != detections;
  }
}