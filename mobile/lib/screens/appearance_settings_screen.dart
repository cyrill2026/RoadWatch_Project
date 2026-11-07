import 'package:flutter/material.dart';

import '../services/appearance_service.dart';
import '../widgets/glass/glass_surface.dart';

class AppearanceSettingsScreen extends StatelessWidget {
  const AppearanceSettingsScreen({super.key});
  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<int>(
      valueListenable: AppearanceService.selectedTheme,
      builder: (context, selected, _) {
        final accent = AppearanceService.accents[selected];
        return Scaffold(
          backgroundColor: const Color(0xFF07111E),
          appBar: AppBar(
            title: const Text(
              'Appearance',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
            backgroundColor: const Color(0xFF091727),
          ),
          body: SafeArea(
            child: ListView(
              padding: const EdgeInsets.all(18),
              children: [
                GlassSurface(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'MAKE ROADWATCH YOURS',
                        style: TextStyle(
                          color: accent,
                          fontSize: 11,
                          letterSpacing: 1.8,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 12),
                      const Text(
                        'Drive in your color',
                        style: TextStyle(
                          fontSize: 25,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Choose the accent used in navigation, actions, and status surfaces. Your choice is saved on this phone.',
                        style: TextStyle(color: Color(0xFFB4C8D8), height: 1.5),
                      ),
                      const SizedBox(height: 18),
                      Container(
                        height: 6,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: [accent.withValues(alpha: .18), accent],
                          ),
                          borderRadius: BorderRadius.circular(10),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 20),
                const Text(
                  'COLOR PALETTES',
                  style: TextStyle(
                    fontWeight: FontWeight.w800,
                    fontSize: 12,
                    letterSpacing: 1.5,
                  ),
                ),
                const SizedBox(height: 12),
                ...List.generate(AppearanceService.accents.length, (i) {
                  final color = AppearanceService.accents[i];
                  final active = i == selected;
                  return Padding(
                    padding: const EdgeInsets.only(bottom: 9),
                    child: Material(
                      color: active
                          ? color.withValues(alpha: .13)
                          : const Color(0x661C3045),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(17),
                        side: BorderSide(
                          color: active
                              ? color.withValues(alpha: .7)
                              : Colors.white.withValues(alpha: .09),
                        ),
                      ),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(17),
                        onTap: () => AppearanceService.choose(i),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 16,
                            vertical: 15,
                          ),
                          child: Row(
                            children: [
                              Container(
                                width: 27,
                                height: 27,
                                decoration: BoxDecoration(
                                  color: color,
                                  shape: BoxShape.circle,
                                  boxShadow: active
                                      ? [
                                          BoxShadow(
                                            color: color.withValues(alpha: .35),
                                            blurRadius: 14,
                                          ),
                                        ]
                                      : null,
                                ),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Text(
                                  AppearanceService.names[i],
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                              if (active)
                                Icon(Icons.check_circle_rounded, color: color),
                            ],
                          ),
                        ),
                      ),
                    ),
                  );
                }),
                const SizedBox(height: 10),
                const Text(
                  'Live detection remains red for safety. Theme changes do not affect model accuracy, saves, or offline synchronization.',
                  style: TextStyle(
                    color: Color(0xFF90A9BF),
                    fontSize: 12,
                    height: 1.5,
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
