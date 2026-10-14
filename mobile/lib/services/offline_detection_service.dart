// ============================================================
// RoadWatch — Offline Detection Service
// File: lib/services/offline_detection_service.dart
// ============================================================

import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

class OfflineDetectionService {
  // ============================================================
  // STORAGE KEY
  // ============================================================

  static const String _pendingDetectionsKey =
      'roadwatch_pending_detections';

  // ============================================================
  // SAVE PENDING DETECTION
  // ============================================================
  //
  // Stores a detection locally when the FastAPI backend
  // cannot be reached.
  //
  // The record remains on the device until a future sync
  // successfully uploads it to the backend.
  //
  // ============================================================

  static Future<Map<String, dynamic>>
      savePendingDetection({
    required String damageType,
    required double confidence,
    required double latitude,
    required double longitude,
    DateTime? detectedAt,
  }) async {
    final preferences =
        await SharedPreferences.getInstance();

    final timestamp =
        detectedAt ?? DateTime.now();

    final localId =
        'roadwatch_${timestamp.microsecondsSinceEpoch}';

    final record =
        <String, dynamic>{
      'local_id': localId,
      'damage_type': damageType,
      'confidence': confidence,
      'latitude': latitude,
      'longitude': longitude,
      'detected_at':
          timestamp.toIso8601String(),
      'sync_status': 'pending',
    };

    final storedRecords =
        preferences.getStringList(
              _pendingDetectionsKey,
            ) ??
            <String>[];

    storedRecords.add(
      jsonEncode(record),
    );

    final saved =
        await preferences.setStringList(
      _pendingDetectionsKey,
      storedRecords,
    );

    if (!saved) {
      throw Exception(
        'Failed to save offline detection.',
      );
    }

    return record;
  }

  // ============================================================
  // GET PENDING DETECTIONS
  // ============================================================

  static Future<
      List<Map<String, dynamic>>>
      getPendingDetections() async {
    final preferences =
        await SharedPreferences.getInstance();

    final storedRecords =
        preferences.getStringList(
              _pendingDetectionsKey,
            ) ??
            <String>[];

    final pendingDetections =
        <Map<String, dynamic>>[];

    for (final encodedRecord
        in storedRecords) {
      try {
        final decoded =
            jsonDecode(
          encodedRecord,
        );

        if (decoded
            is Map<String, dynamic>) {
          pendingDetections.add(
            decoded,
          );
        } else if (decoded is Map) {
          pendingDetections.add(
            Map<String, dynamic>.from(
              decoded,
            ),
          );
        }
      } catch (_) {
        // Ignore malformed local records instead
        // of breaking the entire pending queue.
      }
    }

    return pendingDetections;
  }

  // ============================================================
  // GET PENDING DETECTION COUNT
  // ============================================================

  static Future<int>
      getPendingDetectionCount() async {
    final pendingDetections =
        await getPendingDetections();

    return pendingDetections.length;
  }

  // ============================================================
  // CHECK FOR PENDING DETECTIONS
  // ============================================================

  static Future<bool>
      hasPendingDetections() async {
    final count =
        await getPendingDetectionCount();

    return count > 0;
  }

  // ============================================================
  // REMOVE ONE PENDING DETECTION
  // ============================================================
  //
  // This will later be called only AFTER FastAPI confirms that
  // a pending record has been successfully uploaded.
  //
  // ============================================================

  static Future<bool>
      removePendingDetection(
    String localId,
  ) async {
    final preferences =
        await SharedPreferences.getInstance();

    final storedRecords =
        preferences.getStringList(
              _pendingDetectionsKey,
            ) ??
            <String>[];

    final remainingRecords =
        <String>[];

    bool recordFound = false;

    for (final encodedRecord
        in storedRecords) {
      try {
        final decoded =
            jsonDecode(
          encodedRecord,
        );

        if (decoded is Map) {
          final record =
              Map<String, dynamic>.from(
            decoded,
          );

          if (record['local_id']
                  ?.toString() ==
              localId) {
            recordFound = true;
            continue;
          }
        }

        remainingRecords.add(
          encodedRecord,
        );
      } catch (_) {
        // Preserve malformed records rather than
        // deleting unknown local data silently.
        remainingRecords.add(
          encodedRecord,
        );
      }
    }

    if (!recordFound) {
      return false;
    }

    return preferences.setStringList(
      _pendingDetectionsKey,
      remainingRecords,
    );
  }

  // ============================================================
  // CLEAR ALL PENDING DETECTIONS
  // ============================================================
  //
  // Primarily useful during development/testing.
  // RoadWatch synchronization should normally remove records
  // individually only after confirmed successful upload.
  //
  // ============================================================

  static Future<bool>
      clearPendingDetections() async {
    final preferences =
        await SharedPreferences.getInstance();

    return preferences.remove(
      _pendingDetectionsKey,
    );
  }
}