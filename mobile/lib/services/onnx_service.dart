import 'package:flutter/foundation.dart';
import 'package:flutter_onnxruntime/flutter_onnxruntime.dart';
import 'package:image/image.dart' as img;

class OnnxDetection {
  final String className;
  final double confidence;

  final double x1;
  final double y1;
  final double x2;
  final double y2;

  OnnxDetection({
    required this.className,
    required this.confidence,
    required this.x1,
    required this.y1,
    required this.x2,
    required this.y2,
  });
}

class OnnxPerformance {
  final Duration decode;
  final Duration resize;
  final Duration tensor;
  final Duration inference;
  final Duration parsing;
  final Duration nms;
  final Duration total;

  final int detectionCount;

  const OnnxPerformance({
    required this.decode,
    required this.resize,
    required this.tensor,
    required this.inference,
    required this.parsing,
    required this.nms,
    required this.total,
    required this.detectionCount,
  });

  double get decodeMs => decode.inMicroseconds / 1000.0;

  double get resizeMs => resize.inMicroseconds / 1000.0;

  double get tensorMs => tensor.inMicroseconds / 1000.0;

  double get inferenceMs => inference.inMicroseconds / 1000.0;

  double get parsingMs => parsing.inMicroseconds / 1000.0;

  double get nmsMs => nms.inMicroseconds / 1000.0;

  double get totalMs => total.inMicroseconds / 1000.0;
}

class OnnxService {
  OrtSession? _session;

  Float32List? _inputBuffer;

  OnnxPerformance? _lastPerformance;

  OnnxPerformance? get lastPerformance => _lastPerformance;

  static const String modelPath = 'assets/models/roadwatch_model.onnx';

  static const int inputWidth = 640;
  static const int inputHeight = 640;

  static const double confidenceThreshold = 0.35;

  static const double iouThreshold = 0.45;

  static const List<String> classNames = [
    'Longitudinal Crack',
    'Transverse Crack',
    'Alligator Crack',
    'Pothole',
  ];

  // ============================================================
  // LOAD MODEL
  // ============================================================

  Future<void> loadModel() async {
    final ort = OnnxRuntime();

    try {
      final providers = await ort.getAvailableProviders();
      debugPrint('[RoadWatch] Available ONNX providers: $providers');

      if (!providers.contains(OrtProvider.XNNPACK)) {
        debugPrint('[RoadWatch] XNNPACK unavailable; using CPU.');
      }
    } catch (e) {
      debugPrint('[RoadWatch] Provider check failed: $e');
    }

    final sessionOptions = OrtSessionOptions(
      intraOpNumThreads: 2,
      interOpNumThreads: 1,
      providers: [OrtProvider.XNNPACK],
      useArena: true,
    );

    _session = await ort.createSessionFromAsset(
      modelPath,
      options: sessionOptions,
    );

    debugPrint(
      '[RoadWatch] ONNX model loaded with '
      '2 intra-op threads, 1 inter-op thread, XNNPACK provider.',
    );
  }

  // ============================================================
  // JPEG DETECTION
  //
  // Used by single-frame detection.
  // ============================================================

  Future<List<OnnxDetection>> detectFromJpeg(Uint8List jpegBytes) async {
    if (_session == null) {
      throw Exception('ONNX model is not loaded.');
    }

    final decodeStopwatch = Stopwatch()..start();

    final decodedImage = img.decodeImage(jpegBytes);

    decodeStopwatch.stop();

    if (decodedImage == null) {
      throw Exception('Failed to decode camera image.');
    }

    return detectFromImage(
      decodedImage,
      decodeDuration: decodeStopwatch.elapsed,
    );
  }

  // ============================================================
  // DIRECT IMAGE DETECTION
  //
  // Used by the live camera stream.
  //
  // This avoids:
  //
  // RGB → JPEG → JPEG decode
  //
  // ============================================================

  Future<List<OnnxDetection>> detectFromImage(
    img.Image image, {
    Duration decodeDuration = Duration.zero,
  }) async {
    if (_session == null) {
      throw Exception('ONNX model is not loaded.');
    }

    final totalStopwatch = Stopwatch()..start();

    // ==========================================================
    // RESIZE
    // ==========================================================

    final resizeStopwatch = Stopwatch()..start();

    final resizedImage = img.copyResize(
      image,
      width: inputWidth,
      height: inputHeight,
    );

    resizeStopwatch.stop();

    // ==========================================================
    // IMAGE → TENSOR
    // ==========================================================

    final tensorStopwatch = Stopwatch()..start();

    final inputData = _imageToTensor(resizedImage);

    tensorStopwatch.stop();

    final inputTensor = await OrtValue.fromList(inputData, [
      1,
      3,
      inputHeight,
      inputWidth,
    ]);

    // ==========================================================
    // ONNX INFERENCE
    // ==========================================================

    final inferenceStopwatch = Stopwatch()..start();

    final outputs = await _session!.run({'images': inputTensor});

    inferenceStopwatch.stop();

    // ==========================================================
    // PARSE YOLO OUTPUT
    // ==========================================================

    final parsingStopwatch = Stopwatch()..start();

    final rawOutput = outputs['output0'];

    if (rawOutput == null) {
      await inputTensor.dispose();

      for (final output in outputs.values) {
        await output.dispose();
      }

      throw Exception('YOLO output "output0" was not found.');
    }

    final outputData = await rawOutput.asFlattenedList();

    final parsedDetections = _parseYoloOutput(outputData);

    parsingStopwatch.stop();

    // ==========================================================
    // NON-MAXIMUM SUPPRESSION
    // ==========================================================

    final nmsStopwatch = Stopwatch()..start();

    final finalDetections = _applyNms(parsedDetections);

    nmsStopwatch.stop();

    // ==========================================================
    // CLEAN UP ONNX VALUES
    // ==========================================================

    await inputTensor.dispose();

    for (final output in outputs.values) {
      await output.dispose();
    }

    totalStopwatch.stop();

    // ==========================================================
    // SAVE PERFORMANCE DATA
    // ==========================================================

    _lastPerformance = OnnxPerformance(
      decode: decodeDuration,
      resize: resizeStopwatch.elapsed,
      tensor: tensorStopwatch.elapsed,
      inference: inferenceStopwatch.elapsed,
      parsing: parsingStopwatch.elapsed,
      nms: nmsStopwatch.elapsed,
      total: totalStopwatch.elapsed,
      detectionCount: finalDetections.length,
    );

    // ==========================================================
    // PERFORMANCE LOG
    //
    // Per-candidate YOLO logging has intentionally been removed.
    // ==========================================================

    debugPrint(
      '========== ROADWATCH YOLO PERFORMANCE ==========\n'
      'Decode:    '
      '${_lastPerformance!.decodeMs.toStringAsFixed(1)} ms\n'
      'Resize:    '
      '${_lastPerformance!.resizeMs.toStringAsFixed(1)} ms\n'
      'Tensor:    '
      '${_lastPerformance!.tensorMs.toStringAsFixed(1)} ms\n'
      'Inference: '
      '${_lastPerformance!.inferenceMs.toStringAsFixed(1)} ms\n'
      'Parsing:   '
      '${_lastPerformance!.parsingMs.toStringAsFixed(1)} ms\n'
      'NMS:       '
      '${_lastPerformance!.nmsMs.toStringAsFixed(1)} ms\n'
      'TOTAL:     '
      '${_lastPerformance!.totalMs.toStringAsFixed(1)} ms\n'
      'Detections: '
      '${_lastPerformance!.detectionCount}\n'
      '================================================',
    );

    return finalDetections;
  }

  // ============================================================
  // IMAGE → ONNX TENSOR
  //
  // Float32List is used instead of List<double>.
  //
  // This is more appropriate for neural-network tensor data
  // and reduces memory usage for the input tensor.
  // ============================================================

  Float32List _imageToTensor(img.Image image) {
    final pixelCount = inputWidth * inputHeight;

    // Allocate the large tensor buffer only when needed.
    final inputData = _inputBuffer ??= Float32List(pixelCount * 3);

    final Uint8List rgbBytes = image.getBytes(order: img.ChannelOrder.rgb);

    final greenOffset = pixelCount;
    final blueOffset = pixelCount * 2;

    for (int i = 0; i < pixelCount; i++) {
      final byteIndex = i * 3;

      inputData[i] = rgbBytes[byteIndex] / 255.0;
      inputData[greenOffset + i] = rgbBytes[byteIndex + 1] / 255.0;
      inputData[blueOffset + i] = rgbBytes[byteIndex + 2] / 255.0;
    }

    return inputData;
  }

  // ============================================================
  // YOLO OUTPUT PARSING
  // ============================================================

  // ============================================================
  // YOLO OUTPUT PARSING
  // ============================================================

  // ============================================================
  // YOLO OUTPUT PARSING
  // ============================================================

  // ============================================================
  // YOLO OUTPUT PARSING
  // ============================================================

  List<OnnxDetection> _parseYoloOutput(List<dynamic> output) {
    final detections = <OnnxDetection>[];

    const int numClasses = 4;
    const int numBoxes = 8400;
    const int potholeClassIndex = 3;

    int belowThresholdPotholeCandidates = 0;

    double highestPotholeClassScore = 0.0;
    double highestPotholeScoreBelowThreshold = 0.0;

    int strongestPotholeCandidateIndex = -1;
    int strongestPotholeCandidateClass = -1;

    for (int i = 0; i < numBoxes; i++) {
      final x = (output[i] as num).toDouble();
      final y = (output[numBoxes + i] as num).toDouble();
      final width = (output[2 * numBoxes + i] as num).toDouble();
      final height = (output[3 * numBoxes + i] as num).toDouble();

      double bestConfidence = 0.0;
      int bestClass = -1;

      // Find the highest-scoring class for this candidate.
      for (int c = 0; c < numClasses; c++) {
        final confidence = (output[(4 + c) * numBoxes + i] as num).toDouble();

        if (confidence > bestConfidence) {
          bestConfidence = confidence;
          bestClass = c;
        }
      }

      // Diagnostic: inspect the pothole score even when another
      // class has a higher score for this candidate.
      final potholeScore =
          (output[(4 + potholeClassIndex) * numBoxes + i] as num).toDouble();

      if (potholeScore > highestPotholeClassScore) {
        highestPotholeClassScore = potholeScore;
        strongestPotholeCandidateIndex = i;
        strongestPotholeCandidateClass = bestClass;
      }

      if (potholeScore < confidenceThreshold &&
          potholeScore > highestPotholeScoreBelowThreshold) {
        highestPotholeScoreBelowThreshold = potholeScore;
      }

      if (bestClass == potholeClassIndex &&
          bestConfidence < confidenceThreshold) {
        belowThresholdPotholeCandidates++;
      }

      // Preserve the original class-selection and filtering behavior.
      if (bestConfidence < confidenceThreshold ||
          bestClass < 0 ||
          bestClass >= classNames.length) {
        continue;
      }

      final x1 = x - width / 2;
      final y1 = y - height / 2;
      final x2 = x + width / 2;
      final y2 = y + height / 2;

      detections.add(
        OnnxDetection(
          className: classNames[bestClass],
          confidence: bestConfidence,
          x1: x1,
          y1: y1,
          x2: x2,
          y2: y2,
        ),
      );
    }

    debugPrint(
      '[RoadWatch] Strongest pothole-class score: '
      '${highestPotholeClassScore.toStringAsFixed(3)} | '
      'candidate index: $strongestPotholeCandidateIndex | '
      'winning class index: $strongestPotholeCandidateClass',
    );

    debugPrint(
      '[RoadWatch] Below-threshold pothole candidates: '
      '$belowThresholdPotholeCandidates | '
      'highest pothole-class score below threshold: '
      '${highestPotholeScoreBelowThreshold.toStringAsFixed(3)}',
    );

    final potholes = detections.where((d) => d.className == 'Pothole').toList();

    if (potholes.isNotEmpty) {
      potholes.sort((a, b) => b.confidence.compareTo(a.confidence));

      debugPrint(
        '[RoadWatch] Accepted potholes: ${potholes.length} | '
        'highest confidence: '
        '${potholes.first.confidence.toStringAsFixed(3)}',
      );
    } else {
      debugPrint('[RoadWatch] No accepted pothole candidates.');
    }

    return detections;
  }

  // ============================================================
  // NON-MAXIMUM SUPPRESSION
  // ============================================================

  List<OnnxDetection> _applyNms(List<OnnxDetection> detections) {
    if (detections.length <= 1) {
      return detections;
    }

    final result = <OnnxDetection>[];

    final grouped = <String, List<OnnxDetection>>{};

    for (final detection in detections) {
      grouped.putIfAbsent(detection.className, () => []).add(detection);
    }

    for (final classDetections in grouped.values) {
      classDetections.sort((a, b) => b.confidence.compareTo(a.confidence));

      final remaining = List<OnnxDetection>.from(classDetections);

      while (remaining.isNotEmpty) {
        final current = remaining.removeAt(0);

        result.add(current);

        remaining.removeWhere(
          (other) => _calculateIoU(current, other) > iouThreshold,
        );
      }
    }

    return result;
  }

  // ============================================================
  // IOU
  // ============================================================

  double _calculateIoU(OnnxDetection a, OnnxDetection b) {
    final intersectionLeft = a.x1 > b.x1 ? a.x1 : b.x1;

    final intersectionTop = a.y1 > b.y1 ? a.y1 : b.y1;

    final intersectionRight = a.x2 < b.x2 ? a.x2 : b.x2;

    final intersectionBottom = a.y2 < b.y2 ? a.y2 : b.y2;

    final intersectionWidth = intersectionRight - intersectionLeft;

    final intersectionHeight = intersectionBottom - intersectionTop;

    if (intersectionWidth <= 0 || intersectionHeight <= 0) {
      return 0.0;
    }

    final intersectionArea = intersectionWidth * intersectionHeight;

    final areaA = (a.x2 - a.x1) * (a.y2 - a.y1);

    final areaB = (b.x2 - b.x1) * (b.y2 - b.y1);

    final unionArea = areaA + areaB - intersectionArea;

    if (unionArea <= 0) {
      return 0.0;
    }

    return intersectionArea / unionArea;
  }

  // ============================================================
  // DISPOSE
  // ============================================================

  Future<void> dispose() async {
    await _session?.close();

    _session = null;
  }
}
