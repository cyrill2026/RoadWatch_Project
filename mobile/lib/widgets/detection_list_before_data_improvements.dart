import 'package:flutter/material.dart';

import '../models/detection_model.dart';

class DetectionList extends StatelessWidget {
  final List<DetectionModel> detections;

  const DetectionList({
    super.key,
    required this.detections,
  });

  @override
  Widget build(BuildContext context) {
    if (detections.isEmpty) {
      return const Center(
        child: Text(
          'No detections loaded',
        ),
      );
    }

    return ListView.builder(
      shrinkWrap: true,
      physics:
          const NeverScrollableScrollPhysics(),
      itemCount: detections.length,
      itemBuilder: (context, index) {
        final detection = detections[index];

        return Card(
          margin: const EdgeInsets.symmetric(
            horizontal: 16,
            vertical: 5,
          ),
          child: ListTile(
            leading: const Icon(
              Icons.warning_amber_rounded,
            ),
            title: Text(
              detection.damageType,
            ),
            subtitle: Text(
              'Confidence: '
              '${detection.confidence}\n'
              'Location: '
              '${detection.latitude}, '
              '${detection.longitude}\n'
              'Detected: '
              '${detection.detectedAt}',
            ),
          ),
        );
      },
    );
  }
}