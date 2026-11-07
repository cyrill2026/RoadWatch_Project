import 'dart:async';

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Presentation-only settings. Does not affect inference or networking.
class AppearanceService {
  AppearanceService._();
  static final ValueNotifier<int> selectedTheme = ValueNotifier<int>(0);
  static const _key = 'roadwatch_ui_accent_v1';
  static const List<Color> accents = <Color>[
    Color(0xFF24D7EB),
    Color(0xFF8B83FF),
    Color(0xFF34D8AA),
    Color(0xFFFFBA72),
    Color(0xFFFF729B),
    Color(0xFFB6D6FF),
  ];
  static const List<String> names = <String>[
    'Arctic Cyan',
    'Electric Violet',
    'Emerald Drive',
    'Sunset Amber',
    'Rose Pulse',
    'Ice Silver',
  ];
  static Color get accent => accents[selectedTheme.value];
  static Color get onAccent {
    final c = accent;
    return ThemeData.estimateBrightnessForColor(c) == Brightness.dark
        ? Colors.white
        : const Color(0xFF081521);
  }

  static Future<void> load() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final index = prefs.getInt(_key) ?? 0;
      selectedTheme.value = index >= 0 && index < accents.length ? index : 0;
    } catch (_) {
      /* Fall back to the original cyan theme. */
    }
  }

  // Apply the color synchronously. Persist it separately, so disk I/O never
  // blocks feedback from the user's tap. Serializing saves avoids out-of-order
  // preferences when several colors are selected rapidly.
  static Future<void> _pendingSave = Future<void>.value();

  static void choose(int index) {
    if (index < 0 || index >= accents.length) return;
    if (selectedTheme.value == index) return;
    selectedTheme.value = index;
    _pendingSave = _pendingSave.catchError((Object _) {}).then((_) async {
      try {
        final prefs = await SharedPreferences.getInstance();
        await prefs.setInt(_key, index);
      } catch (_) {
        // The current session keeps the selected appearance.
      }
    });
    unawaited(_pendingSave);
  }
}
