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
      return const Card(
        margin: EdgeInsets.symmetric(
          horizontal: 16,
        ),
        child: Padding(
          padding: EdgeInsets.all(16),
          child: Center(
            child: Text(
              'No detection history available.',
              textAlign: TextAlign.center,
            ),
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
              'Detection History',
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
              ),
            ),

            const SizedBox(height: 12),

            ...detections.map(
              (detection) {
                final confidence =
                    detection.confidence * 100;

                final detectedTime =
                    detection.detectedAt
                        .toLocal();

                return Card(
                  margin:
                      const EdgeInsets.only(
                    bottom: 10,
                  ),
                  child: Padding(
                    padding:
                        const EdgeInsets.all(12),
                    child: Column(
                      crossAxisAlignment:
                          CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            const Icon(
                              Icons
                                  .warning_amber_rounded,
                            ),

                            const SizedBox(
                              width: 10,
                            ),

                            Expanded(
                              child: Text(
                                detection.damageType,
                                style:
                                    const TextStyle(
                                  fontSize: 16,
                                  fontWeight:
                                      FontWeight.bold,
                                ),
                              ),
                            ),

                            Text(
                              '${confidence.toStringAsFixed(1)}%',
                              style:
                                  const TextStyle(
                                fontWeight:
                                    FontWeight.bold,
                              ),
                            ),
                          ],
                        ),

                        const Divider(),

                        Row(
                          crossAxisAlignment:
                              CrossAxisAlignment.start,
                          children: [
                            const Icon(
                              Icons.location_on,
                              size: 18,
                            ),

                            const SizedBox(
                              width: 8,
                            ),

                            Expanded(
                              child: Text(
                                'Latitude: '
                                '${detection.latitude}\n'
                                'Longitude: '
                                '${detection.longitude}',
                              ),
                            ),
                          ],
                        ),

                        const SizedBox(
                          height: 8,
                        ),

                        Row(
                          children: [
                            const Icon(
                              Icons.access_time,
                              size: 18,
                            ),

                            const SizedBox(
                              width: 8,
                            ),

                            Expanded(
                              child: Text(
                                'Detected: '
                                '${detectedTime.year}-'
                                '${detectedTime.month.toString().padLeft(2, '0')}-'
                                '${detectedTime.day.toString().padLeft(2, '0')} '
                                '${detectedTime.hour.toString().padLeft(2, '0')}:'
                                '${detectedTime.minute.toString().padLeft(2, '0')}:'
                                '${detectedTime.second.toString().padLeft(2, '0')}',
                              ),
                            ),
                          ],
                        ),

                        const SizedBox(
                          height: 8,
                        ),

                        Text(
                          'Detection ID: '
                          '${detection.id}',
                          style: TextStyle(
                            fontSize: 12,
                            color:
                                Theme.of(context)
                                    .colorScheme
                                    .onSurfaceVariant,
                          ),
                        ),
                      ],
                    ),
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