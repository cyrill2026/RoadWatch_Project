import 'package:flutter/material.dart';

import '../services/onnx_service.dart';

class DetectionResults extends StatelessWidget {
  final List<OnnxDetection> detections;
  final bool isLiveDetection;

  const DetectionResults({
    super.key,
    required this.detections,
    required this.isLiveDetection,
  });

  @override
  Widget build(BuildContext context) {
    if (detections.isEmpty) {
      return const Card(
        margin: EdgeInsets.symmetric(
          horizontal: 16,
        ),
        child: Padding(
          padding: EdgeInsets.all(16),
          child: Text(
            'No YOLO detections yet.',
            textAlign: TextAlign.center,
          ),
        ),
      );
    }

    return Card(
      margin: const EdgeInsets.symmetric(
        horizontal: 16,
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment:
              CrossAxisAlignment.start,
          children: [
            const Text(
              'YOLO Detection Results',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 12),
            ...detections.map(
              (detection) {
                return ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: Icon(
                    Icons.warning_amber_rounded,
                    color:
                        isLiveDetection
                            ? Colors.red
                            : null,
                  ),
                  title: Text(
                    detection.className,
                  ),
                  subtitle: Text(
                    'Confidence: '
                    '${(detection.confidence * 100).toStringAsFixed(1)}%',
                  ),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}