import 'package:flutter/material.dart';

class GpsStatus extends StatelessWidget {
  final String locationStatus;

  const GpsStatus({
    super.key,
    required this.locationStatus,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        const Text(
          'Current GPS Location',
          style: TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.bold,
          ),
        ),

        const SizedBox(height: 8),

        Text(
          locationStatus,
          textAlign: TextAlign.center,
        ),
      ],
    );
  }
}