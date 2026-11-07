import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import 'offline_detection_service.dart';

/// On-device read-only snapshot of server records plus the existing pending queue.
/// The original synchronization mechanism is not modified.
class LocalInsightsService {
  static const _cacheKey = 'roadwatch_cached_server_detections_v1';

  // Preserve old records when the backend returns a partial or paginated list.
  // Never clear local history simply because the server is temporarily empty.
  static Future<void> cacheServerRecords(List<dynamic> records) async {
    final prefs = await SharedPreferences.getInstance();
    final existing = prefs.getStringList(_cacheKey) ?? <String>[];
    final combined = <String, Map<String, dynamic>>{};
    void merge(dynamic item) {
      if (item is! Map) return;
      final record = Map<String, dynamic>.from(item);
      if (record['damage_type']?.toString().toLowerCase() != 'pothole') return;
      final id = record['id']?.toString();
      final localId = record['local_id']?.toString();
      final key = (id != null && id.isNotEmpty)
          ? 'id:$id'
          : (localId != null && localId.isNotEmpty)
          ? 'local:$localId'
          : '${record['detected_at']}:${record['latitude']}:${record['longitude']}';
      combined[key] = {...?combined[key], ...record};
    }

    for (final raw in existing) {
      try {
        merge(jsonDecode(raw));
      } catch (_) {}
    }
    for (final record in records) {
      merge(record);
    }
    final sorted = combined.values.toList()
      ..sort(
        (a, b) => (b['detected_at']?.toString() ?? '').compareTo(
          a['detected_at']?.toString() ?? '',
        ),
      );
    await prefs.setStringList(_cacheKey, sorted.map(jsonEncode).toList());
  }

  static Future<void> cacheServerRecord(Map<String, dynamic> record) async {
    await cacheServerRecords([record]);
  }

  static Future<List<Map<String, dynamic>>> loadLocalRecords() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getStringList(_cacheKey) ?? <String>[];
    final items = <Map<String, dynamic>>[];
    for (final raw in saved) {
      try {
        final obj = jsonDecode(raw);
        if (obj is Map) items.add(Map<String, dynamic>.from(obj));
      } catch (_) {}
    }
    final pending = await OfflineDetectionService.getPendingDetections();
    for (final item in pending) {
      if (item['damage_type']?.toString().toLowerCase() == 'pothole') {
        items.add({...item, 'sync_status': 'pending'});
      }
    }
    items.sort(
      (a, b) => (b['detected_at']?.toString() ?? '').compareTo(
        a['detected_at']?.toString() ?? '',
      ),
    );
    return items;
  }
}
