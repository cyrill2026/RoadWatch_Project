import 'appearance_settings_screen.dart';
// ============================================================
// RoadWatch — Home Screen
// File: lib/screens/home_screen.dart
// ============================================================

import 'dart:async';
import 'dart:io';

import 'package:camera/camera.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:geolocator/geolocator.dart';

import '../models/detection_model.dart';
import '../services/api_service.dart';
import '../services/audio_service.dart';
import '../services/camera_service.dart';
import '../services/gps_service.dart';
import '../services/image_processing_service.dart';
import '../services/offline_detection_service.dart';
import '../services/onnx_service.dart';

import '../widgets/camera/camera_controls.dart';
import '../widgets/camera/camera_status_overlay.dart';
import '../widgets/camera/roadwatch_camera_view.dart';
import 'pothole_map_screen.dart';
import 'offline_insights_screen.dart';
import '../services/local_insights_service.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final CameraService cameraService = CameraService();
  final OnnxService onnxService = OnnxService();
  final AudioService audioService = AudioService();

  StreamSubscription<Position>? gpsSubscription;

  Timer? liveDetectionTimer;
  Timer? backendConnectivityTimer;
  DateTime? _lastHistoryAutoRefresh;

  bool isCameraReady = false;
  bool isModelLoaded = false;
  bool isDetecting = false;
  bool isLiveDetection = false;
  bool isProcessingStreamFrame = false;

  bool isAutomaticallySaving = false;

  // Prevent two pending synchronization jobs from
  // running at the same time.
  bool isSynchronizingPendingDetections = false;

  // ============================================================
  // BACKEND CONNECTIVITY
  // ============================================================

  bool isBackendOnline = false;
  bool hasCheckedBackend = false;
  bool isCheckingBackendConnection = false;

  static const Duration backendCheckInterval = Duration(seconds: 5);

  CameraImage? latestCameraImage;

  String status = 'Starting RoadWatch...';

  String locationStatus = 'Location not loaded';

  String modelStatus = 'YOLO model not loaded';

  double? latitude;
  double? longitude;

  List<DetectionModel> detections = [];

  // Detections used by the camera preview.
  List<OnnxDetection> currentDetections = [];

  // Display-only persistence for briefly missed frames.
  List<OnnxDetection> _lastDisplayedDetections = [];

  DateTime? _lastDisplayedDetectionTime;

  static const Duration _detectionDisplayGracePeriod = Duration(
    milliseconds: 500,
  );

  DateTime? lastAlertTime;

  // ============================================================
  // AUTOMATIC RECORDING CONTROL
  // ============================================================

  static const Duration automaticSaveCooldown = Duration(seconds: 5);

  static const double automaticSaveDistanceMeters = 10.0;

  DateTime? lastAutomaticSaveTime;
  DateTime? lastAutomaticAttemptTime;

  String? lastAutomaticDamageType;

  double? lastAutomaticLatitude;
  double? lastAutomaticLongitude;

  // ============================================================
  // LIVE DETECTION PERFORMANCE CONTROL
  // ============================================================

  static const Duration liveInferenceInterval = Duration(milliseconds: 300);

  static const Duration alertCooldown = Duration(seconds: 3);

  int _liveDebugFrameCount = 0;

  // ============================================================
  // PRODUCTION DETECTION TARGET
  // ============================================================
  //
  // The ONNX model still retains its original class outputs, but
  // the RoadWatch production workflow is intentionally limited
  // to Pothole detections. All other model classes are ignored
  // before alerts, display, automatic recording, or manual save.
  // ============================================================

  static const String productionDetectionClass = 'Pothole';

  List<OnnxDetection> filterProductionDetections(List<OnnxDetection> results) {
    return results
        .where(
          (detection) =>
              detection.className.trim().toLowerCase() ==
              productionDetectionClass.toLowerCase(),
        )
        .toList();
  }

  void _updateDisplayedDetections(List<OnnxDetection> freshDetections) {
    final now = DateTime.now();

    if (freshDetections.isNotEmpty) {
      _lastDisplayedDetections = List<OnnxDetection>.of(freshDetections);

      _lastDisplayedDetectionTime = now;
      currentDetections = freshDetections;
      return;
    }

    final lastSeen = _lastDisplayedDetectionTime;

    if (lastSeen != null &&
        now.difference(lastSeen) < _detectionDisplayGracePeriod) {
      currentDetections = List<OnnxDetection>.of(_lastDisplayedDetections);
    } else {
      currentDetections = [];
      _lastDisplayedDetections = [];
      _lastDisplayedDetectionTime = null;
    }
  }

  // ============================================================
  // DETECTION STATISTICS
  // ============================================================

  bool isLoadingStatistics = false;

  int totalDetections = 0;
  int totalPotholes = 0;

  double averageConfidence = 0.0;

  DateTime? latestDetection;

  // ============================================================
  // INITIALIZATION
  // ============================================================

  @override
  void initState() {
    super.initState();
    initializeRoadWatch();
  }

  Future<void> initializeRoadWatch() async {
    await initializeCamera();

    await initializeModel();

    await checkBackendConnection(refreshStatisticsOnReconnect: false);

    if (isBackendOnline) {
      await synchronizePendingDetections();

      if (isBackendOnline) {
        await loadDetectionStatistics();
        unawaited(_refreshHistorySnapshot());
      }
    }

    startBackendConnectivityMonitoring();
  }

  // Fetch history in the background when connected, without changing camera state.
  // Throttle refresh to avoid network work on each connectivity check.
  Future<void> _refreshHistorySnapshot() async {
    if (!isBackendOnline) return;
    final now = DateTime.now();
    if (_lastHistoryAutoRefresh != null &&
        now.difference(_lastHistoryAutoRefresh!) < const Duration(minutes: 2)) {
      return;
    }
    _lastHistoryAutoRefresh = now;
    try {
      final records = await ApiService.getDetections();
      await LocalInsightsService.cacheServerRecords(records);
    } catch (error) {
      debugPrint('RoadWatch background history refresh skipped: $error');
    }
  }

  // ============================================================
  // BACKEND CONNECTIVITY CHECK
  // ============================================================

  Future<void> checkBackendConnection({
    bool refreshStatisticsOnReconnect = true,
  }) async {
    if (isCheckingBackendConnection) {
      return;
    }

    isCheckingBackendConnection = true;

    final previousOnlineState = isBackendOnline;

    final previousCheckCompleted = hasCheckedBackend;

    final online = await ApiService.checkBackendConnection();

    if (!mounted) {
      isCheckingBackendConnection = false;
      return;
    }

    final hasReconnected =
        previousCheckCompleted && !previousOnlineState && online;

    setState(() {
      isBackendOnline = online;
      hasCheckedBackend = true;
      isCheckingBackendConnection = false;
    });

    debugPrint(
      'RoadWatch backend connection: '
      '${online ? 'ONLINE' : 'OFFLINE'}',
    );

    if (hasReconnected) {
      debugPrint(
        'RoadWatch reconnect detected. '
        'Checking pending offline records...',
      );

      unawaited(
        handleBackendReconnect(refreshStatistics: refreshStatisticsOnReconnect),
      );

      return;
    }

    if (previousCheckCompleted && online) {
      unawaited(synchronizePendingDetections());
    }
  }

  // ============================================================
  // HANDLE BACKEND RECONNECT
  // ============================================================

  Future<void> handleBackendReconnect({bool refreshStatistics = true}) async {
    await synchronizePendingDetections();

    if (!mounted || !isBackendOnline) {
      return;
    }

    if (refreshStatistics) {
      await loadDetectionStatistics();
    }
    unawaited(_refreshHistorySnapshot());
  }

  // ============================================================
  // SYNCHRONIZE PENDING OFFLINE DETECTIONS
  // ============================================================

  Future<void> synchronizePendingDetections() async {
    if (!hasCheckedBackend || !isBackendOnline) {
      return;
    }

    if (isSynchronizingPendingDetections) {
      debugPrint(
        'RoadWatch pending sync skipped: '
        'synchronization already running.',
      );

      return;
    }

    isSynchronizingPendingDetections = true;

    int syncedCount = 0;

    try {
      final pendingDetections =
          await OfflineDetectionService.getPendingDetections();

      if (pendingDetections.isEmpty) {
        debugPrint(
          'RoadWatch pending sync: '
          'no pending detections.',
        );

        return;
      }

      debugPrint(
        '========== ROADWATCH PENDING SYNC ==========\n'
        'Pending records: ${pendingDetections.length}\n'
        '============================================',
      );

      for (final record in pendingDetections) {
        if (!isBackendOnline) {
          debugPrint(
            'RoadWatch pending sync stopped: '
            'backend is offline.',
          );

          break;
        }

        final localId = record['local_id']?.toString();

        final damageType = record['damage_type']?.toString();

        final confidenceValue = record['confidence'];

        final latitudeValue = record['latitude'];

        final longitudeValue = record['longitude'];

        final detectedAtValue = record['detected_at']?.toString();

        if (localId == null ||
            localId.isEmpty ||
            damageType == null ||
            damageType.isEmpty ||
            confidenceValue is! num ||
            latitudeValue is! num ||
            longitudeValue is! num ||
            detectedAtValue == null ||
            detectedAtValue.isEmpty) {
          debugPrint(
            'RoadWatch pending sync skipped malformed record: '
            '${record['local_id'] ?? 'unknown'}',
          );

          continue;
        }

        DateTime detectedAt;

        try {
          detectedAt = DateTime.parse(detectedAtValue).toUtc();
        } catch (_) {
          debugPrint(
            'RoadWatch pending sync skipped: '
            'invalid detected_at for $localId',
          );

          continue;
        }

        try {
          final result = await ApiService.createDetection(
            damageType: damageType,

            confidence: confidenceValue.toDouble(),

            latitude: latitudeValue.toDouble(),

            longitude: longitudeValue.toDouble(),

            detectedAt: detectedAt,

            // ==================================================
            // DUPLICATE PROTECTION
            // ==================================================
            //
            // The same permanent local ID is used as the
            // backend client_detection_id.
            //
            // If FastAPI receives this record again, it returns
            // the existing PostgreSQL row instead of inserting
            // another one.
            // ==================================================
            clientDetectionId: localId,
          );

          final removed = await OfflineDetectionService.removePendingDetection(
            localId,
          );

          if (!removed) {
            debugPrint(
              'RoadWatch pending sync warning: '
              'server accepted $localId '
              'but local queue removal failed.',
            );

            break;
          }

          syncedCount++;

          debugPrint(
            '========== ROADWATCH SYNCED RECORD ==========\n'
            'Local ID:     $localId\n'
            'Client ID:    ${result['client_detection_id']}\n'
            'Server ID:    ${result['id']}\n'
            'Type:         ${result['damage_type']}\n'
            'Confidence:   ${result['confidence']}\n'
            'Detected at:  ${result['detected_at']}\n'
            '=============================================',
          );
        } catch (e) {
          debugPrint(
            'RoadWatch pending sync upload failed '
            'for $localId: $e',
          );

          break;
        }
      }

      final remainingCount =
          await OfflineDetectionService.getPendingDetectionCount();

      debugPrint(
        '========== ROADWATCH SYNC COMPLETE ==========\n'
        'Synced:       $syncedCount\n'
        'Remaining:    $remainingCount\n'
        '=============================================',
      );

      if (syncedCount > 0 && mounted && isBackendOnline) {
        unawaited(loadDetectionStatistics());
      }
    } catch (e) {
      debugPrint(
        'RoadWatch pending synchronization failed: '
        '$e',
      );
    } finally {
      isSynchronizingPendingDetections = false;
    }
  }

  // ============================================================
  // BACKEND CONNECTIVITY MONITOR
  // ============================================================

  void startBackendConnectivityMonitoring() {
    backendConnectivityTimer?.cancel();

    backendConnectivityTimer = Timer.periodic(backendCheckInterval, (_) {
      unawaited(checkBackendConnection());
    });
  }

  // ============================================================
  // CAMERA
  // ============================================================

  Future<void> initializeCamera() async {
    try {
      await cameraService.initialize();

      if (!mounted) {
        return;
      }

      setState(() {
        isCameraReady = true;
        status = 'Camera ready';
      });
    } catch (e) {
      if (!mounted) {
        return;
      }

      setState(() {
        status = 'Camera error: $e';
      });
    }
  }

  // ============================================================
  // YOLO MODEL
  // ============================================================

  Future<void> initializeModel() async {
    if (!mounted) {
      return;
    }

    setState(() {
      modelStatus = 'Loading YOLO model...';

      status = 'Loading YOLO model...';
    });

    try {
      await onnxService.loadModel();

      if (!mounted) {
        return;
      }

      setState(() {
        isModelLoaded = true;

        modelStatus = 'YOLO model loaded successfully';

        status = 'RoadWatch ready';
      });
    } catch (e) {
      if (!mounted) {
        return;
      }

      setState(() {
        modelStatus = 'YOLO model error: $e';

        status = 'Model loading failed';
      });
    }
  }

  // ============================================================
  // AUDIO ALERT
  // ============================================================

  void playDetectionAlert() {
    final now = DateTime.now();

    if (lastAlertTime != null &&
        now.difference(lastAlertTime!) < alertCooldown) {
      return;
    }

    lastAlertTime = now;

    unawaited(audioService.playRoadDamageAlert());
  }

  // ============================================================
  // GPS TRACKING
  // ============================================================

  Future<void> startGpsTracking() async {
    final serviceEnabled = await Geolocator.isLocationServiceEnabled();

    if (!serviceEnabled) {
      throw Exception(
        'Location services are disabled. '
        'Please turn on Location and try again.',
      );
    }

    LocationPermission permission = await Geolocator.checkPermission();

    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();

      if (permission == LocationPermission.denied) {
        throw Exception('Location permission denied.');
      }
    }

    if (permission == LocationPermission.deniedForever) {
      await Geolocator.openAppSettings();

      throw Exception(
        'Location permission is permanently denied. '
        'Please enable location permission in app settings.',
      );
    }

    await gpsSubscription?.cancel();

    gpsSubscription = null;

    final initialPosition = await GpsService.getCurrentLocation();

    if (!mounted) {
      return;
    }

    setState(() {
      latitude = initialPosition.latitude;

      longitude = initialPosition.longitude;

      locationStatus =
          'Latitude: ${initialPosition.latitude}\n'
          'Longitude: ${initialPosition.longitude}';
    });

    gpsSubscription =
        Geolocator.getPositionStream(
          locationSettings: defaultTargetPlatform == TargetPlatform.iOS
              ? AppleSettings(
                  accuracy: LocationAccuracy.high,
                  distanceFilter: 1,
                  activityType: ActivityType.automotiveNavigation,
                  allowBackgroundLocationUpdates: false,
                )
              : AndroidSettings(
                  accuracy: LocationAccuracy.high,
                  distanceFilter: 1,
                  intervalDuration: const Duration(seconds: 1),
                  forceLocationManager: false,
                ),
        ).listen(
          (Position position) {
            if (!mounted) {
              return;
            }

            setState(() {
              latitude = position.latitude;

              longitude = position.longitude;

              locationStatus =
                  'Latitude: ${position.latitude}\n'
                  'Longitude: ${position.longitude}';
            });
          },
          onError: (error) {
            if (!mounted) {
              return;
            }

            setState(() {
              locationStatus = 'GPS tracking error: $error';
            });
          },
        );
  }

  Future<void> stopGpsTracking() async {
    await gpsSubscription?.cancel();
    gpsSubscription = null;
  }

  // ============================================================
  // SINGLE DETECTION
  // ============================================================

  Future<void> runSingleDetection() async {
    if (!isCameraReady || cameraService.controller == null) {
      if (mounted) {
        setState(() {
          status = 'Camera is not ready.';
        });
      }

      return;
    }

    if (!isModelLoaded) {
      if (mounted) {
        setState(() {
          status = 'YOLO model is not loaded.';
        });
      }

      return;
    }

    if (isDetecting) {
      return;
    }

    setState(() {
      isDetecting = true;

      status = 'Capturing camera frame...';

      currentDetections = [];
    });

    final totalStopwatch = Stopwatch()..start();

    try {
      final captureStopwatch = Stopwatch()..start();

      final image = await cameraService.controller!.takePicture();

      captureStopwatch.stop();

      final readStopwatch = Stopwatch()..start();

      final imageBytes = await (() async {
        try {
          return await image.readAsBytes();
        } finally {
          try {
            await File(image.path).delete();
          } catch (e) {
            debugPrint('Could not delete temporary scan image: $e');
          }
        }
      })();

      readStopwatch.stop();

      if (!mounted) {
        return;
      }

      setState(() {
        status = 'Running YOLO inference...';
      });

      final rawResults = await onnxService.detectFromJpeg(imageBytes);

      final results = filterProductionDetections(rawResults);

      totalStopwatch.stop();

      debugPrint(
        '========== ROADWATCH SINGLE DETECTION ==========\n'
        'Camera capture: '
        '${(captureStopwatch.elapsedMicroseconds / 1000).toStringAsFixed(1)} ms\n'
        'Image read:     '
        '${(readStopwatch.elapsedMicroseconds / 1000).toStringAsFixed(1)} ms\n'
        'YOLO pipeline:  '
        '${onnxService.lastPerformance?.totalMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
        'TOTAL cycle:    '
        '${(totalStopwatch.elapsedMicroseconds / 1000).toStringAsFixed(1)} ms\n'
        '================================================',
      );

      if (!mounted) {
        return;
      }

      if (results.isNotEmpty) {
        playDetectionAlert();
      }

      setState(() {
        currentDetections = results;

        isDetecting = false;

        if (results.isEmpty) {
          status = 'No pothole detected.';
        } else {
          status =
              'Detected '
              '${results.length} object(s).';
        }
      });
    } catch (e) {
      totalStopwatch.stop();

      if (!mounted) {
        return;
      }

      setState(() {
        isDetecting = false;

        status = 'Detection error: $e';
      });
    }
  }

  // ============================================================
  // START LIVE DETECTION
  // ============================================================

  Future<void> startLiveDetection() async {
    if (!isCameraReady || cameraService.controller == null) {
      if (mounted) {
        setState(() {
          status = 'Camera is not ready.';
        });
      }

      return;
    }

    if (!isModelLoaded) {
      if (mounted) {
        setState(() {
          status = 'YOLO model is not loaded.';
        });
      }

      return;
    }

    if (isLiveDetection) {
      return;
    }

    setState(() {
      isLiveDetection = true;

      locationStatus = 'Starting GPS tracking...';

      status = 'LIVE: Starting GPS and camera stream...';
    });

    try {
      await startGpsTracking();

      if (!mounted) {
        return;
      }

      latestCameraImage = null;

      isProcessingStreamFrame = false;

      await cameraService.startImageStream(handleCameraImage);

      if (!mounted) {
        return;
      }

      liveDetectionTimer?.cancel();

      liveDetectionTimer = Timer.periodic(liveInferenceInterval, (_) {
        if (!isLiveDetection) {
          return;
        }

        if (isProcessingStreamFrame) {
          return;
        }

        if (latestCameraImage == null) {
          return;
        }

        unawaited(processLatestCameraImage());
      });

      setState(() {
        status = 'Live YOLO detection started.';
      });
    } catch (e) {
      liveDetectionTimer?.cancel();

      liveDetectionTimer = null;

      await cameraService.stopImageStream();

      await stopGpsTracking();

      if (!mounted) {
        return;
      }

      setState(() {
        isLiveDetection = false;

        locationStatus = 'Location error: $e';

        status = 'Cannot start live detection: $e';
      });
    }
  }

  // ============================================================
  // STOP LIVE DETECTION
  // ============================================================

  Future<void> stopLiveDetection() async {
    liveDetectionTimer?.cancel();

    liveDetectionTimer = null;

    await cameraService.stopImageStream();

    await stopGpsTracking();

    latestCameraImage = null;

    isProcessingStreamFrame = false;

    if (!mounted) {
      return;
    }

    setState(() {
      isLiveDetection = false;
      isDetecting = false;

      currentDetections = [];
      _lastDisplayedDetections = [];
      _lastDisplayedDetectionTime = null;

      status = 'Live YOLO detection stopped.';
    });
  }

  // ============================================================
  // CAMERA IMAGE STREAM
  // ============================================================

  void handleCameraImage(CameraImage image) {
    if (!isLiveDetection) {
      return;
    }

    latestCameraImage = image;
  }

  // ============================================================
  // LIVE STREAM FRAME ROTATION
  // ============================================================

  int _getLiveFrameRotation() {
    final controller = cameraService.controller;

    if (controller == null) {
      return 0;
    }

    final cameraDescription = controller.description;

    final sensorOrientation = cameraDescription.sensorOrientation;

    final deviceOrientation = controller.value.deviceOrientation;

    final int deviceRotation;

    switch (deviceOrientation) {
      case DeviceOrientation.portraitUp:
        deviceRotation = 0;
        break;

      case DeviceOrientation.landscapeLeft:
        deviceRotation = 90;
        break;

      case DeviceOrientation.portraitDown:
        deviceRotation = 180;
        break;

      case DeviceOrientation.landscapeRight:
        deviceRotation = 270;
        break;
    }

    if (cameraDescription.lensDirection == CameraLensDirection.front) {
      return (sensorOrientation + deviceRotation) % 360;
    }

    return (sensorOrientation - deviceRotation + 360) % 360;
  }

  // ============================================================
  // PROCESS LATEST STREAM FRAME
  // ============================================================

  Future<void> processLatestCameraImage() async {
    if (!isLiveDetection) {
      return;
    }

    if (isProcessingStreamFrame) {
      return;
    }

    final image = latestCameraImage;

    if (image == null) {
      return;
    }

    isProcessingStreamFrame = true;

    latestCameraImage = null;

    final totalStopwatch = Stopwatch()..start();

    try {
      final conversionStopwatch = Stopwatch()..start();

      final controller = cameraService.controller;

      if (controller == null) {
        return;
      }

      final sensorOrientation = controller.description.sensorOrientation;

      final deviceOrientation = controller.value.deviceOrientation;

      final liveFrameRotation = _getLiveFrameRotation();

      final rgbImage = ImageProcessingService.convertCameraImageToImage(
        image,
        sensorOrientation: liveFrameRotation,
      );

      conversionStopwatch.stop();

      if (!isLiveDetection) {
        return;
      }

      final rawResults = await onnxService.detectFromImage(rgbImage);

      final results = filterProductionDetections(rawResults);

      totalStopwatch.stop();

      if (_liveDebugFrameCount++ % 10 == 0) {
        debugPrint(
          '========== ROADWATCH LIVE STREAM FRAME ==========\n'
          '========== ROADWATCH LIVE STREAM FRAME ==========\n'
          'Camera source:      Continuous Image Stream\n'
          'Sensor orientation: $sensorOrientation°\n'
          'Device orientation: $deviceOrientation\n'
          'Applied rotation:   $liveFrameRotation°\n'
          'Raw frame size:     '
          '${image.width} x ${image.height}\n'
          'YOLO frame size:    '
          '${rgbImage.width} x ${rgbImage.height}\n'
          'YUV → RGB:          '
          '${(conversionStopwatch.elapsedMicroseconds / 1000).toStringAsFixed(1)} ms\n'
          'Decode:             '
          '${onnxService.lastPerformance?.decodeMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
          'Resize:             '
          '${onnxService.lastPerformance?.resizeMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
          'Tensor:             '
          '${onnxService.lastPerformance?.tensorMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
          'Inference:          '
          '${onnxService.lastPerformance?.inferenceMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
          'Parsing:            '
          '${onnxService.lastPerformance?.parsingMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
          'NMS:                '
          '${onnxService.lastPerformance?.nmsMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
          'YOLO pipeline:      '
          '${onnxService.lastPerformance?.totalMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
          'TOTAL cycle:        '
          '${(totalStopwatch.elapsedMicroseconds / 1000).toStringAsFixed(1)} ms\n'
          'Raw detections:     '
          '${rawResults.length}\n'
          'Pothole detections: '
          '${results.length}\n'
          '=================================================',
        );
      }

      if (!mounted || !isLiveDetection) {
        return;
      }

      if (results.isNotEmpty) {
        playDetectionAlert();

        unawaited(automaticallyRecordDetection(results));
      }

      setState(() {
        _updateDisplayedDetections(results);

        if (results.isEmpty) {
          status =
              'Live detection: '
              'No pothole detected.';
        } else {
          status =
              'Live detection: '
              'Detected '
              '${results.length} object(s).';
        }
      });
    } catch (e) {
      totalStopwatch.stop();

      if (!mounted || !isLiveDetection) {
        return;
      }

      debugPrint(
        'RoadWatch stream frame error: '
        '$e',
      );

      setState(() {
        status = 'Live detection error: $e';
      });
    } finally {
      isProcessingStreamFrame = false;
    }
  }

  // ============================================================
  // SAVE DETECTION LOCALLY
  // ============================================================

  Future<void> saveDetectionOffline({
    required OnnxDetection detection,
    required double currentLatitude,
    required double currentLongitude,
  }) async {
    debugPrint(
      'RoadWatch offline save: '
      'writing pending detection locally...',
    );

    final localRecord = await OfflineDetectionService.savePendingDetection(
      damageType: detection.className,
      confidence: detection.confidence,
      latitude: currentLatitude,
      longitude: currentLongitude,
    );

    lastAutomaticSaveTime = DateTime.now();

    lastAutomaticDamageType = detection.className;

    lastAutomaticLatitude = currentLatitude;

    lastAutomaticLongitude = currentLongitude;

    final pendingCount =
        await OfflineDetectionService.getPendingDetectionCount();

    debugPrint(
      '========== ROADWATCH OFFLINE RECORD ==========\n'
      'Local ID:     ${localRecord['local_id']}\n'
      'Type:         ${localRecord['damage_type']}\n'
      'Confidence:   ${localRecord['confidence']}\n'
      'Latitude:     ${localRecord['latitude']}\n'
      'Longitude:    ${localRecord['longitude']}\n'
      'Detected at:  ${localRecord['detected_at']}\n'
      'Sync status:  ${localRecord['sync_status']}\n'
      'Pending:      $pendingCount\n'
      '==============================================',
    );
  }

  // ============================================================
  // AUTOMATIC DETECTION RECORDING
  // ============================================================

  Future<void> automaticallyRecordDetection(List<OnnxDetection> results) async {
    if (!isLiveDetection) {
      debugPrint(
        'RoadWatch automatic recording skipped: '
        'LIVE detection is not active.',
      );
      return;
    }

    final potholeResults = filterProductionDetections(results);

    if (potholeResults.isEmpty) {
      debugPrint(
        'RoadWatch automatic recording skipped: '
        'no pothole detections.',
      );
      return;
    }

    if (latitude == null || longitude == null) {
      debugPrint(
        'RoadWatch automatic recording skipped: '
        'GPS location unavailable.',
      );
      return;
    }

    if (!hasCheckedBackend) {
      debugPrint(
        'RoadWatch automatic recording waiting: '
        'backend status not known yet.',
      );
      return;
    }

    if (isAutomaticallySaving) {
      debugPrint(
        'RoadWatch automatic recording skipped: '
        'another save is still in progress.',
      );
      return;
    }

    final now = DateTime.now();

    if (lastAutomaticAttemptTime != null &&
        now.difference(lastAutomaticAttemptTime!) < automaticSaveCooldown) {
      final remaining =
          automaticSaveCooldown - now.difference(lastAutomaticAttemptTime!);

      debugPrint(
        'RoadWatch automatic recording skipped: '
        'attempt cooldown active '
        '(${remaining.inMilliseconds} ms remaining).',
      );

      return;
    }

    final detection = potholeResults.reduce(
      (current, next) => next.confidence > current.confidence ? next : current,
    );

    final currentLatitude = latitude!;

    final currentLongitude = longitude!;

    if (lastAutomaticSaveTime != null &&
        lastAutomaticLatitude != null &&
        lastAutomaticLongitude != null) {
      final distance = Geolocator.distanceBetween(
        lastAutomaticLatitude!,
        lastAutomaticLongitude!,
        currentLatitude,
        currentLongitude,
      );

      final sameDamageType = lastAutomaticDamageType == detection.className;

      final cooldownFinished =
          now.difference(lastAutomaticSaveTime!) >= automaticSaveCooldown;

      if (sameDamageType && !cooldownFinished) {
        debugPrint(
          'RoadWatch automatic recording skipped: '
          'same damage type still inside save cooldown.',
        );

        return;
      }

      if (sameDamageType && distance < automaticSaveDistanceMeters) {
        debugPrint(
          'RoadWatch automatic recording skipped: '
          'possible duplicate '
          '(${distance.toStringAsFixed(1)} m away, '
          'minimum '
          '$automaticSaveDistanceMeters m).',
        );

        return;
      }

      debugPrint(
        'RoadWatch automatic recording check: '
        'distance=${distance.toStringAsFixed(1)}m, '
        'sameType=$sameDamageType',
      );
    }

    isAutomaticallySaving = true;

    lastAutomaticAttemptTime = now;

    try {
      if (!isBackendOnline) {
        debugPrint(
          'RoadWatch automatic recording route: '
          'OFFLINE -> local pending queue.',
        );

        await saveDetectionOffline(
          detection: detection,
          currentLatitude: currentLatitude,
          currentLongitude: currentLongitude,
        );

        return;
      }

      debugPrint(
        'RoadWatch automatic recording route: '
        'ONLINE -> FastAPI.',
      );

      try {
        final result = await ApiService.createDetection(
          damageType: detection.className,
          confidence: detection.confidence,
          latitude: currentLatitude,
          longitude: currentLongitude,
        );

        try {
          await LocalInsightsService.cacheServerRecord({
            ...result,
            'damage_type': detection.className,
            'confidence': detection.confidence,
            'latitude': currentLatitude,
            'longitude': currentLongitude,
            'detected_at':
                result['detected_at'] ?? DateTime.now().toIso8601String(),
          });
        } catch (cacheError) {
          debugPrint('Local insights cache unavailable: $cacheError');
        }

        lastAutomaticSaveTime = DateTime.now();

        lastAutomaticDamageType = detection.className;

        lastAutomaticLatitude = currentLatitude;

        lastAutomaticLongitude = currentLongitude;

        debugPrint(
          '========== ROADWATCH AUTOMATIC RECORD ==========\n'
          'ID:          ${result['id']}\n'
          'Type:        ${result['damage_type']}\n'
          'Confidence:  ${result['confidence']}\n'
          'Latitude:    ${result['latitude']}\n'
          'Longitude:   ${result['longitude']}\n'
          '================================================',
        );

        if (!mounted) {
          return;
        }

        final savedDetection = DetectionModel.fromJson(result);

        setState(() {
          detections.insert(0, savedDetection);
        });

        unawaited(loadDetectionStatistics());
      } catch (apiError) {
        debugPrint(
          'RoadWatch API save failed. '
          'Falling back to offline storage: '
          '$apiError',
        );

        if (mounted) {
          setState(() {
            isBackendOnline = false;
            hasCheckedBackend = true;
          });
        }

        await saveDetectionOffline(
          detection: detection,
          currentLatitude: currentLatitude,
          currentLongitude: currentLongitude,
        );
      }
    } catch (e) {
      debugPrint(
        'RoadWatch automatic recording failed: '
        '$e',
      );
    } finally {
      isAutomaticallySaving = false;
    }
  }

  // ============================================================
  // SEND DETECTION - MANUAL SAVE
  // ============================================================

  Future<void> sendDetection() async {
    final potholeDetections = filterProductionDetections(currentDetections);

    if (potholeDetections.isEmpty) {
      if (!mounted) {
        return;
      }

      setState(() {
        status =
            'No pothole detection available '
            'to save.';
      });

      return;
    }

    // ==========================================================
    // GET GPS LOCATION IF NOT YET AVAILABLE
    // ==========================================================

    if (latitude == null || longitude == null) {
      if (mounted) {
        setState(() {
          status = 'Getting GPS location...';

          locationStatus = 'Getting current location...';
        });
      }

      try {
        final position = await GpsService.getCurrentLocation();

        if (!mounted) {
          return;
        }

        setState(() {
          latitude = position.latitude;

          longitude = position.longitude;

          locationStatus =
              'Latitude: ${position.latitude}\n'
              'Longitude: ${position.longitude}';
        });

        debugPrint(
          'RoadWatch manual save GPS acquired: '
          '${position.latitude}, '
          '${position.longitude}',
        );
      } catch (e) {
        if (!mounted) {
          return;
        }

        setState(() {
          status = 'Unable to get GPS location: $e';

          locationStatus = 'GPS error: $e';
        });

        return;
      }
    }

    if (!mounted) {
      return;
    }

    final detection = potholeDetections.first;

    // ==========================================================
    // MANUAL OFFLINE SAVE HELPER
    // ==========================================================
    //
    // RUN detections use the same persistent pending queue as
    // LIVE mode, but manual saves do not modify the automatic
    // recording cooldown / duplicate-tracking state.
    // ==========================================================

    Future<void> saveManualDetectionOffline() async {
      final localRecord = await OfflineDetectionService.savePendingDetection(
        damageType: detection.className,

        confidence: detection.confidence,

        latitude: latitude!,

        longitude: longitude!,
      );

      final pendingCount =
          await OfflineDetectionService.getPendingDetectionCount();

      debugPrint(
        '========== ROADWATCH MANUAL OFFLINE RECORD ==========\n'
        'Local ID:     ${localRecord['local_id']}\n'
        'Type:         ${localRecord['damage_type']}\n'
        'Confidence:   ${localRecord['confidence']}\n'
        'Latitude:     ${localRecord['latitude']}\n'
        'Longitude:    ${localRecord['longitude']}\n'
        'Detected at:  ${localRecord['detected_at']}\n'
        'Sync status:  ${localRecord['sync_status']}\n'
        'Pending:      $pendingCount\n'
        '====================================================',
      );

      if (!mounted) {
        return;
      }

      setState(() {
        status =
            'Detection saved offline.\n'
            'Type: ${detection.className}\n'
            'Confidence: '
            '${(detection.confidence * 100).toStringAsFixed(1)}%\n'
            'Location: '
            '${latitude!}, ${longitude!}\n'
            'Pending sync: $pendingCount';
      });
    }

    // ==========================================================
    // CHECK BACKEND STATUS IF UNKNOWN
    // ==========================================================

    if (!hasCheckedBackend) {
      setState(() {
        status = 'Checking backend connection...';
      });

      await checkBackendConnection(refreshStatisticsOnReconnect: false);

      if (!mounted) {
        return;
      }
    }

    // ==========================================================
    // OFFLINE ROUTE
    // ==========================================================

    if (!isBackendOnline) {
      try {
        debugPrint(
          'RoadWatch manual save route: '
          'OFFLINE -> local pending queue.',
        );

        await saveManualDetectionOffline();
      } catch (e) {
        if (!mounted) {
          return;
        }

        setState(() {
          status = 'Unable to save detection offline: $e';
        });
      }

      return;
    }

    // ==========================================================
    // ONLINE ROUTE
    // ==========================================================

    setState(() {
      status = 'Sending detection...';
    });

    try {
      final result = await ApiService.createDetection(
        damageType: detection.className,

        confidence: detection.confidence,

        latitude: latitude!,

        longitude: longitude!,
      );

      try {
        await LocalInsightsService.cacheServerRecord({
          ...result,
          'damage_type': detection.className,
          'confidence': detection.confidence,
          'latitude': latitude,
          'longitude': longitude,
          'detected_at':
              result['detected_at'] ?? DateTime.now().toIso8601String(),
        });
      } catch (cacheError) {
        debugPrint('Local insights cache unavailable: $cacheError');
      }
      if (!mounted) {
        return;
      }

      setState(() {
        status =
            'Detection saved!\n'
            'ID: ${result['id']}\n'
            'Type: ${result['damage_type']}\n'
            'Confidence: '
            '${result['confidence']}\n'
            'Location: '
            '${result['latitude']}, '
            '${result['longitude']}';
      });

      unawaited(loadDetectionStatistics());
    } catch (apiError) {
      debugPrint(
        'RoadWatch manual API save failed. '
        'Falling back to offline storage: '
        '$apiError',
      );

      if (mounted) {
        setState(() {
          isBackendOnline = false;
          hasCheckedBackend = true;
        });
      }

      try {
        await saveManualDetectionOffline();
      } catch (offlineError) {
        if (!mounted) {
          return;
        }

        setState(() {
          status =
              'API save failed and offline save failed: '
              '$offlineError';
        });
      }
    }
  }

  // ============================================================
  // LOAD DETECTION HISTORY
  // ============================================================

  Future<void> loadDetections() async {
    setState(() {
      status = 'Loading detections...';
    });

    try {
      final result = await ApiService.getDetections();

      await LocalInsightsService.cacheServerRecords(result);

      final loadedDetections = result
          .map((json) => DetectionModel.fromJson(json))
          .toList();

      if (!mounted) {
        return;
      }

      setState(() {
        detections = loadedDetections;

        status =
            'Loaded '
            '${loadedDetections.length} detections';
      });

      unawaited(loadDetectionStatistics());
    } catch (e) {
      if (!mounted) {
        return;
      }

      setState(() {
        status = 'API error: $e';
      });
    }
  }

  // ============================================================
  // OPEN DETECTION HISTORY
  // ============================================================

  Future<void> openDetectionHistory() async {
    if (!mounted) return;
    if (isBackendOnline) unawaited(_refreshHistorySnapshot());
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => const OfflineInsightsScreen()),
    );
  }

  // ============================================================
  // OPEN DETECTION STATISTICS
  // ============================================================

  Future<void> openDetectionStatistics() async {
    await loadDetectionStatistics();

    if (!mounted) {
      return;
    }

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Theme.of(context).scaffoldBackgroundColor,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (sheetContext) {
        return StatefulBuilder(
          builder: (context, setSheetState) {
            return SafeArea(
              child: SizedBox(
                height: MediaQuery.of(context).size.height * 0.78,
                child: Column(
                  children: [
                    const SizedBox(height: 10),

                    Container(
                      width: 42,
                      height: 4,
                      decoration: BoxDecoration(
                        color: Theme.of(context).colorScheme.onSurfaceVariant
                            .withValues(alpha: 0.35),
                        borderRadius: BorderRadius.circular(999),
                      ),
                    ),

                    Padding(
                      padding: const EdgeInsets.fromLTRB(20, 16, 12, 8),
                      child: Row(
                        children: [
                          const Icon(Icons.analytics_rounded),

                          const SizedBox(width: 10),

                          const Expanded(
                            child: Text(
                              'Pothole Statistics',
                              style: TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),

                          IconButton(
                            onPressed: isLoadingStatistics
                                ? null
                                : () async {
                                    await loadDetectionStatistics();

                                    if (mounted) {
                                      setSheetState(() {});
                                    }
                                  },
                            icon: isLoadingStatistics
                                ? const SizedBox(
                                    width: 18,
                                    height: 18,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                    ),
                                  )
                                : const Icon(Icons.refresh_rounded),
                            tooltip: 'Refresh statistics',
                          ),

                          IconButton(
                            onPressed: () {
                              Navigator.pop(context);
                            },
                            icon: const Icon(Icons.close_rounded),
                          ),
                        ],
                      ),
                    ),

                    const Divider(height: 1),

                    Expanded(
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.only(top: 16, bottom: 24),
                        child: buildStatisticsCard(),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  // ============================================================
  // LOAD DETECTION STATISTICS
  // ============================================================

  Future<void> loadDetectionStatistics() async {
    if (isLoadingStatistics) {
      return;
    }

    if (mounted) {
      setState(() {
        isLoadingStatistics = true;
      });
    }

    try {
      final result = await ApiService.getDetectionStatistics();

      if (!mounted) {
        return;
      }

      setState(() {
        totalDetections = (result['total_detections'] as num?)?.toInt() ?? 0;

        totalPotholes = (result['total_potholes'] as num?)?.toInt() ?? 0;

        averageConfidence =
            (result['average_confidence'] as num?)?.toDouble() ?? 0.0;

        final latest = result['latest_detection'];

        latestDetection = latest == null
            ? null
            : DateTime.parse(latest.toString());

        isLoadingStatistics = false;
      });
    } catch (e) {
      if (!mounted) {
        return;
      }

      setState(() {
        isLoadingStatistics = false;
      });

      debugPrint(
        'RoadWatch statistics loading failed: '
        '$e',
      );
    }
  }

  // ============================================================
  // DISPOSE
  // ============================================================

  @override
  void dispose() {
    backendConnectivityTimer?.cancel();

    backendConnectivityTimer = null;

    liveDetectionCleanup();

    cameraService.dispose();

    onnxService.dispose();

    audioService.dispose();

    super.dispose();
  }

  void liveDetectionCleanup() {
    liveDetectionTimer?.cancel();

    liveDetectionTimer = null;

    unawaited(cameraService.stopImageStream());

    unawaited(stopGpsTracking());

    latestCameraImage = null;

    isProcessingStreamFrame = false;

    isAutomaticallySaving = false;
  }

  // ============================================================
  // STATISTICS CARD
  // ============================================================

  Widget buildStatisticsCard() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'DETECTION INTELLIGENCE',
            style: TextStyle(
              color: Color(0xFF7DC8DF),
              fontSize: 11,
              letterSpacing: 2,
              fontWeight: FontWeight.w800,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Road monitoring insights',
            style: TextStyle(fontSize: 21, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: _premiumMetric(
                  'TOTAL RECORDS',
                  '$totalDetections',
                  Icons.route_outlined,
                  const Color(0xFF38CDEA),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _premiumMetric(
                  'POTHOLES',
                  '$totalPotholes',
                  Icons.report_problem_outlined,
                  const Color(0xFFFF808A),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          _premiumMetric(
            'AVERAGE MODEL CONFIDENCE',
            '${(averageConfidence * 100).toStringAsFixed(2)}%',
            Icons.insights_rounded,
            const Color(0xFF4BE0B5),
          ),
          const SizedBox(height: 13),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(17),
            decoration: BoxDecoration(
              color: const Color(0xFF14283E),
              borderRadius: BorderRadius.circular(19),
              border: Border.all(color: const Color(0xFF274359)),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  children: [
                    Icon(Icons.schedule, size: 18, color: Color(0xFF42D6EA)),
                    SizedBox(width: 8),
                    Text(
                      'LATEST DETECTION',
                      style: TextStyle(
                        fontSize: 11,
                        letterSpacing: 1.2,
                        color: Color(0xFFA0BBD1),
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 13),
                Text(
                  latestDetection == null
                      ? 'No detections yet'
                      : _formatDateTime(latestDetection!),
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          const Text(
            'Values are loaded from the connected RoadWatch API.',
            style: TextStyle(color: Color(0xFF8CA7BB), fontSize: 11),
          ),
        ],
      ),
    );
  }

  Widget _premiumMetric(
    String label,
    String value,
    IconData icon,
    Color accent,
  ) {
    return Container(
      padding: const EdgeInsets.all(17),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF1A3047), Color(0xFF102036)],
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFF28475C)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: accent, size: 22),
          const SizedBox(height: 16),
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(
              fontSize: 27,
              fontWeight: FontWeight.w900,
              letterSpacing: -.6,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            label,
            style: const TextStyle(
              fontSize: 10,
              letterSpacing: 1,
              color: Color(0xFFA5BBCF),
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }

  String _formatDateTime(DateTime dateTime) {
    final local = dateTime.toLocal();

    return '${local.year}-'
        '${local.month.toString().padLeft(2, '0')}-'
        '${local.day.toString().padLeft(2, '0')} '
        '${local.hour.toString().padLeft(2, '0')}:'
        '${local.minute.toString().padLeft(2, '0')}:'
        '${local.second.toString().padLeft(2, '0')}';
  }

  // ============================================================
  // CAMERA UI
  // ============================================================

  Widget _buildCameraScreen() {
    final controller = cameraService.controller;

    if (!isCameraReady || controller == null) {
      return const Center(child: CircularProgressIndicator());
    }

    return Stack(
      fit: StackFit.expand,
      children: [
        RoadWatchCameraView(
          controller: controller,
          detections: currentDetections,
        ),

        CameraStatusOverlay(
          isLiveDetection: isLiveDetection,

          isModelLoaded: isModelLoaded,

          locationStatus: locationStatus,

          modelStatus: modelStatus,

          status: status,

          showBackendStatus: true,

          hasCheckedBackend: hasCheckedBackend,

          isBackendOnline: isBackendOnline,
          onOpenAppearance: () => Navigator.of(context).push(
            MaterialPageRoute<void>(
              builder: (_) => const AppearanceSettingsScreen(),
            ),
          ),
        ),

        Align(
          alignment: Alignment.bottomCenter,
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 290),
            switchInCurve: Curves.easeOutCubic,
            switchOutCurve: Curves.easeInCubic,
            transitionBuilder: (child, animation) => FadeTransition(
              opacity: animation,
              child: SizeTransition(
                sizeFactor: animation,
                alignment: Alignment.bottomCenter,
                child: child,
              ),
            ),
            child: KeyedSubtree(
              key: ValueKey<bool>(isLiveDetection),
              child: CameraControls(
                isLiveDetection: isLiveDetection,

                isDetecting: isDetecting,

                isAutomaticallySaving: isAutomaticallySaving,

                onLiveDetection: isLiveDetection
                    ? stopLiveDetection
                    : startLiveDetection,

                onSingleDetection: runSingleDetection,

                onSaveDetection: sendDetection,

                onHistory: openDetectionHistory,

                onStatistics: openDetectionStatistics,

                onMap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => const PotholeMapScreen(),
                    ),
                  );
                },
              ),
            ),
          ),
        ),
      ],
    );
  }

  // ============================================================
  // UI
  // ============================================================

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF07111E),
      body: _buildCameraScreen(),
    );
  }
}
