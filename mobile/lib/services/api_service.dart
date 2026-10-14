
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;

import 'backend_discovery_service.dart';

// ============================================================
// RoadWatch — API Service
// File: lib/services/api_service.dart
//
// Automatic local backend discovery
//
// Supports:
// - Home Wi-Fi
// - School Wi-Fi when local communication is permitted
// - Phone hotspot without internet
// - Offline detection synchronization
//
// No fixed laptop IP address is required.
// ============================================================

class ApiService {

  // ==========================================================
  // CONNECTION CONFIGURATION
  // ==========================================================

  static const Duration connectivityTimeout =
      Duration(seconds: 3);

  static const Duration apiRequestTimeout =
      Duration(seconds: 4);

  static const Duration discoveryRetryDelay =
      Duration(seconds: 6);

  // Current discovered backend address.
  //
  // Example:
  // http://192.168.1.6:8000
  //
  // This address is discovered automatically.
  // It is not hardcoded.

  static Uri? _backendUri;

  // Prevent multiple simultaneous discovery operations.

  static Future<Uri?>? _discoveryFuture;

  // Avoid continuously running discovery when offline.

  static DateTime? _lastDiscoveryFailure;

  // ==========================================================
  // RESOLVE CURRENT BACKEND
  // ==========================================================

  static Future<Uri?> _resolveBackend() async {

    // Reuse the currently discovered backend.

    if (_backendUri != null) {
      return _backendUri;
    }

    // If discovery is already running, reuse its result.

    if (_discoveryFuture != null) {
      return await _discoveryFuture!;
    }

    // Avoid repeated discovery attempts while offline.

    if (_lastDiscoveryFailure != null) {

      final elapsed = DateTime.now().difference(
        _lastDiscoveryFailure!,
      );

      if (elapsed < discoveryRetryDelay) {
        return null;
      }
    }

    // Search for the RoadWatch backend.

    final discoveryFuture =
        BackendDiscoveryService.discoverBackend();

    _discoveryFuture = discoveryFuture;

    try {

      final discoveredBackend =
          await discoveryFuture;

      if (discoveredBackend != null) {

        _backendUri = discoveredBackend;

        _lastDiscoveryFailure = null;

        return discoveredBackend;
      }

      _lastDiscoveryFailure = DateTime.now();

      return null;

    } finally {

      if (identical(
        _discoveryFuture,
        discoveryFuture,
      )) {
        _discoveryFuture = null;
      }
    }
  }

  // ==========================================================
  // INVALIDATE AN UNREACHABLE BACKEND
  // ==========================================================

  static void _invalidateBackend(Uri address) {

    if (_backendUri == address) {
      _backendUri = null;
    }
  }

  // ==========================================================
  // CHECK BACKEND CONNECTION
  // ==========================================================

  static Future<bool> checkBackendConnection() async {

    try {

      // Find the backend if no address is currently known.

      final backend = await _resolveBackend();

      if (backend == null) {
        return false;
      }

      // Verify that the currently selected backend
      // is still reachable.

      final connected =
          await BackendDiscoveryService.verifyBackend(
        backend,
      );

      if (connected) {
        return true;
      }

      // The previous backend is no longer reachable.
      // This may happen after changing Wi-Fi networks.

      _invalidateBackend(backend);

      // Try discovering the backend on the current network.

      final newBackend = await _resolveBackend();

      if (newBackend == null) {
        return false;
      }

      return await BackendDiscoveryService.verifyBackend(
        newBackend,
      );

    } catch (_) {

      _backendUri = null;

      return false;
    }
  }

  // ==========================================================
  // EXECUTE REQUEST USING CURRENT BACKEND
  // ==========================================================

  static Future<http.Response> _executeRequest(
    Future<http.Response> Function(Uri backend)
        request,
  ) async {

    final backend = await _resolveBackend();

    if (backend == null) {

      throw Exception(
        'RoadWatch backend unavailable. '
        'Detection records must remain in the '
        'offline queue until reconnection.',
      );
    }

    try {

      return await request(backend);

    } on SocketException {

      // The current backend may have changed its IP.

      _invalidateBackend(backend);

      rethrow;

    } on TimeoutException {

      // The backend may be unreachable.

      _invalidateBackend(backend);

      rethrow;

    } on http.ClientException {

      // A network connection error may have occurred.

      _invalidateBackend(backend);

      rethrow;
    }
  }

  // ==========================================================
  // CREATE DETECTION
  // ==========================================================
  //
  // Preserve the original RoadWatch detection payload.
  //
  // detectedAt:
  // - null for normal ONLINE detections
  // - original detection time for offline synchronization
  //
  // clientDetectionId:
  // - null for normal ONLINE detections
  // - local_id for offline synchronization
  //
  // The backend uses client_detection_id as an idempotency
  // key to prevent duplicate PostgreSQL records.
  //
  // ==========================================================

  static Future<Map<String, dynamic>> createDetection({
    required String damageType,
    required double confidence,
    required double latitude,
    required double longitude,
    DateTime? detectedAt,
    String? clientDetectionId,
  }) async {

    final body = <String, dynamic>{
      'damage_type': damageType,
      'confidence': confidence,
      'latitude': latitude,
      'longitude': longitude,
    };

    if (detectedAt != null) {

      body['detected_at'] =
          detectedAt.toIso8601String();
    }

    if (clientDetectionId != null &&
        clientDetectionId.trim().isNotEmpty) {

      body['client_detection_id'] =
          clientDetectionId.trim();
    }

    // Use the automatically discovered backend.

    final response = await _executeRequest(
      (backend) => http.post(
        backend.resolve('/detections'),
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: jsonEncode(body),
      ).timeout(apiRequestTimeout),
    );

    if (response.statusCode >= 200 &&
        response.statusCode < 300) {

      final decoded = jsonDecode(
        response.body,
      );

      if (decoded is Map<String, dynamic>) {
        return decoded;
      }

      if (decoded is Map) {
        return Map<String, dynamic>.from(
          decoded,
        );
      }

      throw Exception(
        'Invalid detection response received.',
      );
    }

    throw Exception(
      'Failed to create detection: '
      '${response.statusCode} '
      '${response.body}',
    );
  }

  // ==========================================================
  // GET DETECTIONS
  // ==========================================================

  static Future<List<dynamic>> getDetections() async {

    final response = await _executeRequest(
      (backend) => http.get(
        backend.resolve('/detections'),
        headers: {
          'Accept': 'application/json',
        },
      ).timeout(apiRequestTimeout),
    );

    if (response.statusCode >= 200 &&
        response.statusCode < 300) {

      return List<dynamic>.from(
        jsonDecode(response.body),
      );
    }

    throw Exception(
      'Failed to get detections: '
      '${response.statusCode}',
    );
  }

  // ==========================================================
  // GET DETECTION STATISTICS
  // ==========================================================

  static Future<Map<String, dynamic>>
      getDetectionStatistics() async {

    final response = await _executeRequest(
      (backend) => http.get(
        backend.resolve('/detections/statistics'),
        headers: {
          'Accept': 'application/json',
        },
      ).timeout(apiRequestTimeout),
    );

    if (response.statusCode >= 200 &&
        response.statusCode < 300) {

      return Map<String, dynamic>.from(
        jsonDecode(response.body),
      );
    }

    throw Exception(
      'Failed to get detection statistics: '
      '${response.statusCode}',
    );
  }
}