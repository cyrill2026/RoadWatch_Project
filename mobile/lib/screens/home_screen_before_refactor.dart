import 'dart:async';

import 'package:flutter/material.dart';
import 'package:camera/camera.dart';
import 'package:geolocator/geolocator.dart';
import 'package:image/image.dart' as img;

import '../models/detection_model.dart';
import '../services/api_service.dart';
import '../services/audio_service.dart';
import '../services/camera_service.dart';
import '../services/gps_service.dart';
import '../services/onnx_service.dart';
import '../widgets/camera_view.dart';
import '../widgets/detection_list.dart';
import '../widgets/gps_status.dart';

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

  bool isCameraReady = false;
  bool isModelLoaded = false;
  bool isDetecting = false;
  bool isLiveDetection = false;
  bool isProcessingStreamFrame = false;

  CameraImage? latestCameraImage;

  String status = 'Starting RoadWatch...';

  String locationStatus = 'Location not loaded';

  String modelStatus = 'YOLO model not loaded';

  double? latitude;
  double? longitude;

  List<DetectionModel> detections = [];

  List<OnnxDetection> currentDetections = [];

  DateTime? lastAlertTime;

  // ============================================================
  // LIVE DETECTION PERFORMANCE CONTROL
  // ============================================================

  // Controls how often a new live YOLO inference is allowed
  // to begin.
  //
  // The camera can continue producing frames, but RoadWatch
  // only processes the newest available frame at this interval.
  //
  // This does NOT change the YOLO model.
  static const Duration liveInferenceInterval =
      Duration(milliseconds: 1500);

  static const Duration alertCooldown =
      Duration(seconds: 3);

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

        modelStatus =
            'YOLO model loaded successfully';

        status = 'RoadWatch ready';
      });
    } catch (e) {
      if (!mounted) {
        return;
      }

      setState(() {
        modelStatus =
            'YOLO model error: $e';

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
        now.difference(lastAlertTime!) <
            alertCooldown) {
      return;
    }

    lastAlertTime = now;

    unawaited(
      audioService.playRoadDamageAlert(),
    );
  }

  // ============================================================
  // GPS TRACKING
  // ============================================================

  Future<void> startGpsTracking() async {
    final serviceEnabled =
        await Geolocator.isLocationServiceEnabled();

    if (!serviceEnabled) {
      throw Exception(
        'Location services are disabled. '
        'Please turn on Location and try again.',
      );
    }

    LocationPermission permission =
        await Geolocator.checkPermission();

    if (permission ==
        LocationPermission.denied) {
      permission =
          await Geolocator.requestPermission();

      if (permission ==
          LocationPermission.denied) {
        throw Exception(
          'Location permission denied.',
        );
      }
    }

    if (permission ==
        LocationPermission.deniedForever) {
      await Geolocator.openAppSettings();

      throw Exception(
        'Location permission is permanently denied. '
        'Please enable location permission in app settings.',
      );
    }

    await gpsSubscription?.cancel();

    gpsSubscription = null;

    final initialPosition =
        await GpsService.getCurrentLocation();

    if (!mounted) {
      return;
    }

    setState(() {
      latitude = initialPosition.latitude;

      longitude = initialPosition.longitude;

      locationStatus =
          'Latitude: '
          '${initialPosition.latitude}\n'
          'Longitude: '
          '${initialPosition.longitude}';
    });

    gpsSubscription =
        Geolocator.getPositionStream(
      locationSettings: AndroidSettings(
        accuracy: LocationAccuracy.high,
        distanceFilter: 1,
        intervalDuration:
            const Duration(seconds: 1),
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
              'Latitude: '
              '${position.latitude}\n'
              'Longitude: '
              '${position.longitude}';
        });
      },
      onError: (error) {
        if (!mounted) {
          return;
        }

        setState(() {
          locationStatus =
              'GPS tracking error: '
              '$error';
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
    if (!isCameraReady ||
        cameraService.controller == null) {
      if (mounted) {
        setState(() {
          status =
              'Camera is not ready.';
        });
      }

      return;
    }

    if (!isModelLoaded) {
      if (mounted) {
        setState(() {
          status =
              'YOLO model is not loaded.';
        });
      }

      return;
    }

    if (isDetecting) {
      return;
    }

    setState(() {
      isDetecting = true;

      status =
          'Capturing camera frame...';

      currentDetections = [];
    });

    final totalStopwatch =
        Stopwatch()..start();

    try {
      final captureStopwatch =
          Stopwatch()..start();

      final image =
          await cameraService.controller!
              .takePicture();

      captureStopwatch.stop();

      final readStopwatch =
          Stopwatch()..start();

      final imageBytes =
          await image.readAsBytes();

      readStopwatch.stop();

      if (!mounted) {
        return;
      }

      setState(() {
        status =
            'Running YOLO inference...';
      });

      final results =
          await onnxService.detectFromJpeg(
        imageBytes,
      );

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
          status =
              'No road damage detected.';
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

        status =
            'Detection error: $e';
      });
    }
  }

  // ============================================================
  // START LIVE DETECTION
  // ============================================================

  Future<void> startLiveDetection() async {
    if (!isCameraReady ||
        cameraService.controller == null) {
      if (mounted) {
        setState(() {
          status =
              'Camera is not ready.';
        });
      }

      return;
    }

    if (!isModelLoaded) {
      if (mounted) {
        setState(() {
          status =
              'YOLO model is not loaded.';
        });
      }

      return;
    }

    if (isLiveDetection) {
      return;
    }

    setState(() {
      isLiveDetection = true;

      locationStatus =
          'Starting GPS tracking...';

      status =
          'Starting Live Detection...';
    });

    try {
      await startGpsTracking();

      if (!mounted) {
        return;
      }

      latestCameraImage = null;

      isProcessingStreamFrame = false;

      await cameraService.startImageStream(
        handleCameraImage,
      );

      if (!mounted) {
        return;
      }

      // --------------------------------------------------------
      // START FIXED-RATE LIVE DETECTION SCHEDULER
      // --------------------------------------------------------
      //
      // The camera callback only stores the newest frame.
      // This timer controls when RoadWatch actually starts
      // an expensive YOLO inference.
      //
      // This prevents repeated asynchronous processing requests
      // from being created by incoming camera frames.
      liveDetectionTimer?.cancel();

      liveDetectionTimer =
          Timer.periodic(
        liveInferenceInterval,
        (_) {
          if (!isLiveDetection) {
            return;
          }

          if (isProcessingStreamFrame) {
            return;
          }

          if (latestCameraImage == null) {
            return;
          }

          unawaited(
            processLatestCameraImage(),
          );
        },
      );

      setState(() {
        status =
            'Live YOLO detection started.';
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

        locationStatus =
            'Location error: $e';

        status =
            'Cannot start live detection: $e';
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

      status =
          'Live YOLO detection stopped.';
    });
  }

  // ============================================================
  // CAMERA IMAGE STREAM
  // ============================================================

  void handleCameraImage(
    CameraImage image,
  ) {
    if (!isLiveDetection) {
      return;
    }

    // ----------------------------------------------------------
    // NEWEST-FRAME BUFFER
    // ----------------------------------------------------------
    //
    // The camera can produce frames much faster than YOLO can
    // process them.
    //
    // Therefore, never queue old frames.
    //
    // Only the newest frame is kept for the next scheduled
    // inference cycle.
    latestCameraImage = image;

    // IMPORTANT:
    //
    // No RGB conversion happens here.
    // No YOLO inference happens here.
    // No asynchronous processing is started here.
    //
    // The timer controls the expensive processing stage.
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

    // ----------------------------------------------------------
    // LOCK PROCESSING
    // ----------------------------------------------------------

    isProcessingStreamFrame = true;

    // Remove the frame from the waiting slot immediately.
    //
    // Any newer camera frame arriving while YOLO is running
    // replaces the slot with the newest frame.
    latestCameraImage = null;

    final totalStopwatch =
        Stopwatch()..start();

    try {
      // --------------------------------------------------------
      // YUV420 → RGB
      // --------------------------------------------------------

      final conversionStopwatch =
          Stopwatch()..start();

      final rgbImage =
          convertCameraImageToImage(
        image,
      );

      conversionStopwatch.stop();

      if (!isLiveDetection) {
        return;
      }

      // ========================================================
      // SAME TRAINED YOLO MODEL
      // ========================================================

      final results =
          await onnxService.detectFromImage(
        rgbImage,
      );

      totalStopwatch.stop();

      debugPrint(
        '========== ROADWATCH LIVE STREAM FRAME ==========\n'
        'Camera source:  Continuous Image Stream\n'
        'YUV → RGB:      '
        '${(conversionStopwatch.elapsedMicroseconds / 1000).toStringAsFixed(1)} ms\n'
        'Decode:         '
        '${onnxService.lastPerformance?.decodeMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
        'Resize:         '
        '${onnxService.lastPerformance?.resizeMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
        'Tensor:         '
        '${onnxService.lastPerformance?.tensorMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
        'Inference:      '
        '${onnxService.lastPerformance?.inferenceMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
        'Parsing:        '
        '${onnxService.lastPerformance?.parsingMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
        'NMS:            '
        '${onnxService.lastPerformance?.nmsMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
        'YOLO pipeline:  '
        '${onnxService.lastPerformance?.totalMs.toStringAsFixed(1) ?? 'N/A'} ms\n'
        'TOTAL cycle:    '
        '${(totalStopwatch.elapsedMicroseconds / 1000).toStringAsFixed(1)} ms\n'
        'Detections:     '
        '${results.length}\n'
        '=================================================',
      );

      if (!mounted ||
          !isLiveDetection) {
        return;
      }

      if (results.isNotEmpty) {
        playDetectionAlert();
      }

      setState(() {
        currentDetections = results;

        if (results.isEmpty) {
          status =
              'Live detection: '
              'No road damage.';
        } else {
          status =
              'Live detection: '
              'Detected '
              '${results.length} object(s).';
        }
      });
    } catch (e) {
      totalStopwatch.stop();

      if (!mounted ||
          !isLiveDetection) {
        return;
      }

      debugPrint(
        'RoadWatch stream frame error: '
        '$e',
      );

      setState(() {
        status =
            'Live detection error: $e';
      });
    } finally {
      isProcessingStreamFrame = false;
    }
  }

  // ============================================================
  // CAMERA IMAGE → RGB IMAGE
  //
  // OPTIMIZED YUV420 CONVERSION
  // ============================================================

  img.Image convertCameraImageToImage(
    CameraImage cameraImage,
  ) {
    final format =
        cameraImage.format.group;

    if (format !=
        ImageFormatGroup.yuv420) {
      throw Exception(
        'Unsupported camera image format: '
        '$format',
      );
    }

    final width =
        cameraImage.width;

    final height =
        cameraImage.height;

    final yPlane =
        cameraImage.planes[0];

    final uPlane =
        cameraImage.planes[1];

    final vPlane =
        cameraImage.planes[2];

    final yBytes =
        yPlane.bytes;

    final uBytes =
        uPlane.bytes;

    final vBytes =
        vPlane.bytes;

    final yRowStride =
        yPlane.bytesPerRow;

    final uRowStride =
        uPlane.bytesPerRow;

    final vRowStride =
        vPlane.bytesPerRow;

    final uPixelStride =
        uPlane.bytesPerPixel ?? 1;

    final vPixelStride =
        vPlane.bytesPerPixel ?? 1;

    final image =
        img.Image(
      width: width,
      height: height,
    );

    // ------------------------------------------------------------
    // YUV420 → RGB
    // ------------------------------------------------------------

    for (int y = 0;
        y < height;
        y++) {
      final yRowOffset =
          y * yRowStride;

      final uvRow =
          y >> 1;

      final uRowOffset =
          uvRow * uRowStride;

      final vRowOffset =
          uvRow * vRowStride;

      for (int x = 0;
          x < width;
          x++) {
        final yIndex =
            yRowOffset + x;

        final uvColumn =
            x >> 1;

        final uIndex =
            uRowOffset +
                uvColumn *
                    uPixelStride;

        final vIndex =
            vRowOffset +
                uvColumn *
                    vPixelStride;

        final yValue =
            yBytes[yIndex];

        final uValue =
            uBytes[uIndex] -
                128;

        final vValue =
            vBytes[vIndex] -
                128;

        final red =
            yValue +
                1.402 * vValue;

        final green =
            yValue -
                0.344136 * uValue -
                0.714136 * vValue;

        final blue =
            yValue +
                1.772 * uValue;

        final r =
            red.round().clamp(
              0,
              255,
            );

        final g =
            green.round().clamp(
              0,
              255,
            );

        final b =
            blue.round().clamp(
              0,
              255,
            );

        image.setPixelRgb(
          x,
          y,
          r,
          g,
          b,
        );
      }
    }

    // ==========================================================
    // CAMERA SENSOR ORIENTATION
    // ==========================================================

    final sensorOrientation =
        cameraService
            .controller!
            .description
            .sensorOrientation;

    if (sensorOrientation == 0) {
      debugPrint(
        'Camera sensor orientation: '
        '0° | '
        'YOLO image: '
        '${image.width}x'
        '${image.height}',
      );

      return image;
    }

    final orientedImage =
        img.copyRotate(
      image,
      angle: sensorOrientation,
    );

    debugPrint(
      'Camera sensor orientation: '
      '$sensorOrientation° | '
      'YOLO image: '
      '${orientedImage.width}x'
      '${orientedImage.height}',
    );

    return orientedImage;
  }

  // ============================================================
  // SEND DETECTION
  // ============================================================

  Future<void> sendDetection() async {
    if (latitude == null ||
        longitude == null) {
      setState(() {
        status =
            'GPS location is not available.';
      });

      return;
    }

    if (currentDetections.isEmpty) {
      setState(() {
        status =
            'No YOLO detection available '
            'to send.';
      });

      return;
    }

    setState(() {
      status =
          'Sending detection...';
    });

    try {
      final detection =
          currentDetections.first;

      final result =
          await ApiService.createDetection(
        damageType:
            detection.className,
        confidence:
            detection.confidence,
        latitude:
            latitude!,
        longitude:
            longitude!,
      );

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
    } catch (e) {
      if (!mounted) {
        return;
      }

      setState(() {
        status =
            'API error: $e';
      });
    }
  }

  // ============================================================
  // LOAD DETECTION HISTORY
  // ============================================================

  Future<void> loadDetections() async {
    setState(() {
      status =
          'Loading detections...';
    });

    try {
      final result =
          await ApiService.getDetections();

      final loadedDetections =
          result
              .map(
                (json) =>
                    DetectionModel.fromJson(
                  json,
                ),
              )
              .toList();

      if (!mounted) {
        return;
      }

      setState(() {
        detections =
            loadedDetections;

        status =
            'Loaded '
            '${loadedDetections.length} detections';
      });
    } catch (e) {
      if (!mounted) {
        return;
      }

      setState(() {
        status =
            'API error: $e';
      });
    }
  }

  // ============================================================
  // YOLO RESULT DISPLAY
  // ============================================================

  Widget buildDetectionResults() {
    if (currentDetections.isEmpty) {
      return const Card(
        margin:
            EdgeInsets.symmetric(
          horizontal: 16,
        ),
        child: Padding(
          padding:
              EdgeInsets.all(16),
          child: Text(
            'No YOLO detections yet.',
            textAlign:
                TextAlign.center,
          ),
        ),
      );
    }

    return Card(
      margin:
          const EdgeInsets.symmetric(
        horizontal: 16,
      ),
      child: Padding(
        padding:
            const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment:
              CrossAxisAlignment.start,
          children: [
            const Text(
              'YOLO Detection Results',
              style: TextStyle(
                fontSize: 18,
                fontWeight:
                    FontWeight.bold,
              ),
            ),

            const SizedBox(
              height: 12,
            ),

            ...currentDetections.map(
              (detection) {
                return ListTile(
                  contentPadding:
                      EdgeInsets.zero,

                  leading: Icon(
                    Icons
                        .warning_amber_rounded,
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

  // ============================================================
  // DISPOSE
  // ============================================================

  @override
  void dispose() {
    liveDetectionCleanup();

    cameraService.dispose();

    onnxService.dispose();

    audioService.dispose();

    super.dispose();
  }

  void liveDetectionCleanup() {
    liveDetectionTimer?.cancel();

    liveDetectionTimer = null;

    unawaited(
      cameraService.stopImageStream(),
    );

    unawaited(
      stopGpsTracking(),
    );

    latestCameraImage = null;

    isProcessingStreamFrame = false;
  }

  // ============================================================
  // UI
  // ============================================================

  @override
  Widget build(
    BuildContext context,
  ) {
    return Scaffold(
      appBar: AppBar(
        title:
            const Text('RoadWatch'),
      ),

      body:
          SingleChildScrollView(
        child: Column(
          children: [
            SizedBox(
              width:
                  double.infinity,
              height: 300,
              child:
                  isCameraReady &&
                          cameraService
                                  .controller !=
                              null
                      ? CameraView(
                          controller:
                              cameraService
                                  .controller!,
                          detections:
                              currentDetections,
                        )
                      : const Center(
                          child:
                              CircularProgressIndicator(),
                        ),
            ),

            const SizedBox(
              height: 20,
            ),

            Card(
              margin:
                  const EdgeInsets.symmetric(
                horizontal: 16,
              ),
              child: Padding(
                padding:
                    const EdgeInsets.all(
                  16,
                ),
                child: Row(
                  children: [
                    Icon(
                      isModelLoaded
                          ? Icons.check_circle
                          : Icons.memory,
                      color:
                          isModelLoaded
                              ? Colors.green
                              : null,
                    ),

                    const SizedBox(
                      width: 12,
                    ),

                    Expanded(
                      child:
                          Text(modelStatus),
                    ),
                  ],
                ),
              ),
            ),

            const SizedBox(
              height: 20,
            ),

            GpsStatus(
              locationStatus:
                  locationStatus,
            ),

            const SizedBox(
              height: 20,
            ),

            ElevatedButton.icon(
              onPressed:
                  isDetecting ||
                          isLiveDetection
                      ? null
                      : runSingleDetection,

              icon:
                  isDetecting
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child:
                              CircularProgressIndicator(
                            strokeWidth: 2,
                          ),
                        )
                      : const Icon(
                          Icons.camera,
                        ),

              label:
                  const Text(
                'Run Detection',
              ),
            ),

            const SizedBox(
              height: 10,
            ),

            ElevatedButton.icon(
              onPressed:
                  isLiveDetection
                      ? stopLiveDetection
                      : startLiveDetection,

              icon: Icon(
                isLiveDetection
                    ? Icons.stop
                    : Icons.play_arrow,
              ),

              label: Text(
                isLiveDetection
                    ? 'Stop Live Detection'
                    : 'Start Live Detection',
              ),
            ),

            const SizedBox(
              height: 10,
            ),

            ElevatedButton.icon(
              onPressed:
                  sendDetection,

              icon: const Icon(
                Icons.cloud_upload,
              ),

              label:
                  const Text(
                'Save Detection',
              ),
            ),

            const SizedBox(
              height: 10,
            ),

            OutlinedButton.icon(
              onPressed:
                  loadDetections,

              icon: const Icon(
                Icons.history,
              ),

              label:
                  const Text(
                'Load Detection History',
              ),
            ),

            const SizedBox(
              height: 20,
            ),

            Padding(
              padding:
                  const EdgeInsets.symmetric(
                horizontal: 16,
              ),
              child: Text(
                status,
                textAlign:
                    TextAlign.center,
                style:
                    const TextStyle(
                  fontWeight:
                      FontWeight.w500,
                ),
              ),
            ),

            const SizedBox(
              height: 20,
            ),

            buildDetectionResults(),

            const SizedBox(
              height: 20,
            ),

            DetectionList(
              detections:
                  detections,
            ),

            const SizedBox(
              height: 30,
            ),
          ],
        ),
      ),
    );
  }
}