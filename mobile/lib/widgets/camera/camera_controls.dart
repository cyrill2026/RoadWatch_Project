import '../../services/appearance_service.dart';

import 'package:flutter/material.dart';

import '../glass/glass_surface.dart';

/// Compact, camera-first controls. The callbacks are owned by HomeScreen.
class CameraControls extends StatelessWidget {
  final bool isLiveDetection;
  final bool isDetecting;
  final bool isAutomaticallySaving;
  final VoidCallback onLiveDetection;
  final VoidCallback onSingleDetection;
  final VoidCallback onSaveDetection;
  final VoidCallback onHistory;
  final VoidCallback onStatistics;
  final VoidCallback onMap;

  const CameraControls({
    super.key,
    required this.isLiveDetection,
    required this.isDetecting,
    required this.isAutomaticallySaving,
    required this.onLiveDetection,
    required this.onSingleDetection,
    required this.onSaveDetection,
    required this.onHistory,
    required this.onStatistics,
    required this.onMap,
  });

  static Color get _cyan => AppearanceService.accent;
  static const _surface = Color(0x8214273E);

  @override
  Widget build(BuildContext context) => ValueListenableBuilder<int>(
    valueListenable: AppearanceService.selectedTheme,
    builder: (context, _, child) => _buildAppearance(context),
  );

  Widget _buildAppearance(BuildContext context) {
    final landscape =
        MediaQuery.of(context).orientation == Orientation.landscape;
    if (isLiveDetection) {
      return SafeArea(
        top: false,
        child: Align(
          alignment: landscape ? Alignment.bottomRight : Alignment.bottomCenter,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 0, 12, 9),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 240),
              curve: Curves.easeOutCubic,
              constraints: const BoxConstraints(maxWidth: 250),
              decoration: BoxDecoration(
                color: const Color(0x9B0A1927),
                borderRadius: BorderRadius.circular(28),
                border: Border.all(color: Colors.white24),
              ),
              child: Material(
                color: Colors.transparent,
                child: InkWell(
                  onTap: onLiveDetection,
                  borderRadius: BorderRadius.circular(28),
                  child: const Padding(
                    padding: EdgeInsets.symmetric(horizontal: 20, vertical: 14),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          Icons.stop_circle_rounded,
                          color: Color(0xFFFF7683),
                          size: 23,
                        ),
                        SizedBox(width: 10),
                        Text(
                          'STOP LIVE',
                          style: TextStyle(
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    }
    return SafeArea(
      top: false,
      child: Align(
        alignment: landscape ? Alignment.bottomRight : Alignment.bottomCenter,
        child: ConstrainedBox(
          constraints: BoxConstraints(maxWidth: landscape ? 312 : 600),
          child: Container(
            margin: EdgeInsets.fromLTRB(12, 0, 12, landscape ? 3 : 12),
            padding: EdgeInsets.fromLTRB(
              14,
              landscape ? 8 : 16,
              14,
              landscape ? 8 : 12,
            ),
            decoration: BoxDecoration(
              color: _surface,
              borderRadius: BorderRadius.circular(28),
              border: Border.all(color: Colors.white.withValues(alpha: .29)),
              boxShadow: const [
                BoxShadow(
                  color: Color(0x88000000),
                  blurRadius: 28,
                  offset: Offset(0, 9),
                ),
              ],
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  children: [
                    BreathingStatus(
                      label: isLiveDetection ? 'LIVE • SCANNING' : 'DRIVE MODE',
                      color: isLiveDetection ? const Color(0xFF35E7A8) : _cyan,
                    ),
                    const Spacer(),
                    Text(
                      isAutomaticallySaving
                          ? 'Saving detection…'
                          : 'POTHOLE ONLY',
                      style: const TextStyle(
                        color: Color(0xFF9FB5CC),
                        fontSize: 10,
                        letterSpacing: 1.2,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
                SizedBox(height: landscape ? 7 : 12),
                Row(
                  children: [
                    Expanded(
                      child: _actionButton(
                        label: isLiveDetection ? 'STOP LIVE' : 'START LIVE',
                        icon: isLiveDetection
                            ? Icons.stop_rounded
                            : Icons.videocam_rounded,
                        tint: isLiveDetection ? const Color(0xFFFF6478) : _cyan,
                        active: true,
                        onTap: onLiveDetection,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _actionButton(
                        label: isDetecting ? 'SCANNING…' : 'SCAN ONCE',
                        icon: Icons.radar_rounded,
                        tint: Colors.white,
                        active: false,
                        onTap: (isDetecting || isLiveDetection)
                            ? null
                            : onSingleDetection,
                      ),
                    ),
                  ],
                ),
                SizedBox(height: landscape ? 7 : 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    _navButton(
                      Icons.save_outlined,
                      'Save',
                      isAutomaticallySaving ? null : onSaveDetection,
                    ),
                    _navButton(Icons.history_rounded, 'History', onHistory),
                    _navButton(Icons.map_outlined, 'Map', onMap),
                    _navButton(
                      Icons.insights_rounded,
                      'Insights',
                      onStatistics,
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _actionButton({
    required String label,
    required IconData icon,
    required Color tint,
    required bool active,
    required VoidCallback? onTap,
  }) => SizedBox(
    height: 54,
    child: Material(
      color: active ? tint : const Color(0xFF192A3E),
      borderRadius: BorderRadius.circular(17),
      child: InkWell(
        borderRadius: BorderRadius.circular(17),
        onTap: onTap,
        child: Opacity(
          opacity: onTap == null ? .42 : 1,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                color: active ? const Color(0xFF061623) : tint,
                size: 21,
              ),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: active ? const Color(0xFF061623) : Colors.white,
                    fontSize: 12,
                    fontWeight: FontWeight.w900,
                    letterSpacing: .5,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    ),
  );

  Widget _navButton(IconData icon, String label, VoidCallback? onTap) =>
      Expanded(
        child: Material(
          color: Colors.transparent,
          borderRadius: BorderRadius.circular(14),
          child: InkWell(
            borderRadius: BorderRadius.circular(14),
            onTap: onTap,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 5),
              child: Opacity(
                opacity: onTap == null ? .4 : 1,
                child: Column(
                  children: [
                    Icon(icon, color: const Color(0xFFBDCEE2), size: 22),
                    const SizedBox(height: 6),
                    Text(
                      label,
                      style: const TextStyle(
                        color: Color(0xFFB8C9DD),
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
}
