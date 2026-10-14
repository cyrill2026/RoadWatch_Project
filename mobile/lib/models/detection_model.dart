class DetectionModel {
  final int id;
  final String damageType;
  final double confidence;
  final double latitude;
  final double longitude;
  final DateTime detectedAt;

  DetectionModel({
    required this.id,
    required this.damageType,
    required this.confidence,
    required this.latitude,
    required this.longitude,
    required this.detectedAt,
  });

  factory DetectionModel.fromJson(
    Map<String, dynamic> json,
  ) {
    return DetectionModel(
      id: json['id'],
      damageType: json['damage_type'],
      confidence: (json['confidence'] as num).toDouble(),
      latitude: (json['latitude'] as num).toDouble(),
      longitude: (json['longitude'] as num).toDouble(),
      detectedAt: DateTime.parse(
        json['detected_at'],
      ),
    );
  }
}