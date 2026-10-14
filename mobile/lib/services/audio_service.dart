import 'package:audioplayers/audioplayers.dart';

class AudioService {
  final AudioPlayer _player = AudioPlayer();

  Future<void> playRoadDamageAlert() async {
    await _player.stop();

    await _player.play(
      AssetSource(
        'audio/mixkit-double-beep-tone-alert-2868.wav',
      ),
    );
  }

  Future<void> dispose() async {
    await _player.dispose();
  }
}