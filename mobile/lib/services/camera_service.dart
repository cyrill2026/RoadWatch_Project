import 'package:camera/camera.dart';

class CameraService {
  CameraController? controller;

  bool get isReady => controller?.value.isInitialized ?? false;

  Future<void> initialize() async {
    final cameras = await availableCameras();

    if (cameras.isEmpty) {
      throw Exception('No camera found.');
    }

    final camera = cameras.firstWhere(
      (camera) =>
          camera.lensDirection == CameraLensDirection.back,
      orElse: () => cameras.first,
    );

    controller = CameraController(
      camera,
      ResolutionPreset.medium,
      enableAudio: false,
    );

    await controller!.initialize();
  }

  Future<void> startImageStream(
    void Function(CameraImage image) onImage,
  ) async {
    if (controller == null) {
      throw Exception('Camera is not initialized.');
    }

    if (!controller!.value.isInitialized) {
      throw Exception('Camera is not ready.');
    }

    if (controller!.value.isStreamingImages) {
      return;
    }

    await controller!.startImageStream(onImage);
  }

  Future<void> stopImageStream() async {
    if (controller == null) {
      return;
    }

    if (controller!.value.isStreamingImages) {
      await controller!.stopImageStream();
    }
  }

  Future<void> dispose() async {
    await stopImageStream();

    await controller?.dispose();
    controller = null;
  }
}