import '../../services/appearance_service.dart';

import 'package:flutter/material.dart';

import '../glass/glass_surface.dart';

/// Non-interactive status presentation; all camera and backend state is external.
class CameraStatusOverlay extends StatelessWidget {
  final bool isLiveDetection;
  final bool isModelLoaded;
  final String locationStatus;
  final String modelStatus;
  final String status;
  final bool showBackendStatus;
  final bool hasCheckedBackend;
  final bool isBackendOnline;
  final VoidCallback? onOpenAppearance;

  const CameraStatusOverlay({
    super.key,
    required this.isLiveDetection,
    required this.isModelLoaded,
    required this.locationStatus,
    required this.modelStatus,
    required this.status,
    this.showBackendStatus = false,
    this.hasCheckedBackend = false,
    this.isBackendOnline = false,
    this.onOpenAppearance,
  });

  @override
  Widget build(BuildContext context) => ValueListenableBuilder<int>(
    valueListenable: AppearanceService.selectedTheme,
    builder: (context, _, child) => _buildAppearance(context),
  );

  Widget _buildAppearance(BuildContext context) {
    final gpsReady = locationStatus.startsWith('Latitude:');
    final landscape =
        MediaQuery.orientationOf(context) == Orientation.landscape;
    if (isLiveDetection) {
      return SafeArea(
        child: Align(
          alignment: Alignment.topLeft,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 360),
              child: GlassSurface(
                blur: false,
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 9,
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const BreathingStatus(
                          label: 'LIVE',
                          color: Color(0xFFFF7180),
                        ),
                        const SizedBox(width: 12),
                        Icon(
                          Icons.gps_fixed_rounded,
                          size: 14,
                          color: gpsReady
                              ? const Color(0xFF42E0B2)
                              : const Color(0xFFFFC16B),
                        ),
                        const SizedBox(width: 6),
                        Text(
                          gpsReady ? 'GPS' : 'NO GPS',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        if (status.isNotEmpty) ...[
                          const SizedBox(width: 10),
                          Flexible(
                            child: Text(
                              status,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                color: Color(0xFFAFBED1),
                                fontSize: 10,
                              ),
                            ),
                          ),
                        ],
                        if (!landscape) ...[
                          const SizedBox(width: 10),
                          const Icon(
                            Icons.memory_rounded,
                            color: Color(0xFF42D7E8),
                            size: 14,
                          ),
                        ],
                        if (onOpenAppearance != null) ...[
                          const SizedBox(width: 8),
                          _appearanceButton(),
                        ],
                      ],
                    ),
                    if (status.isNotEmpty) ...[
                      const SizedBox(height: 7),
                      Text(
                        status,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          color: Color(0xFFAFBED1),
                          fontSize: 11,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ),
      );
    }
    return SafeArea(
      child: Align(
        alignment: landscape ? Alignment.topLeft : Alignment.topCenter,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(14, 12, 14, 0),
          child: ConstrainedBox(
            constraints: BoxConstraints(maxWidth: landscape ? 355 : 650),
            child: GlassSurface(
              padding: EdgeInsets.fromLTRB(
                14,
                landscape ? 8 : 12,
                14,
                landscape ? 8 : 12,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: const Color(0xFF103A50),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Icon(
                          Icons.route_rounded,
                          color: AppearanceService.accent,
                          size: 21,
                        ),
                      ),
                      const SizedBox(width: 10),
                      const Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'ROADWATCH',
                              style: TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 1.1,
                                fontSize: 16,
                              ),
                            ),
                            Text(
                              'AI ROAD MONITORING',
                              style: TextStyle(
                                color: Color(0xFF8BA8C4),
                                fontSize: 9,
                                letterSpacing: 1.5,
                              ),
                            ),
                          ],
                        ),
                      ),
                      BreathingStatus(
                        label: isLiveDetection ? 'LIVE' : 'READY',
                        color: isLiveDetection
                            ? const Color(0xFFFF7180)
                            : AppearanceService.accent,
                      ),
                      if (onOpenAppearance != null) ...[
                        const SizedBox(width: 6),
                        _appearanceButton(),
                      ],
                    ],
                  ),
                  SizedBox(height: landscape ? 6 : 12),
                  Wrap(
                    spacing: 7,
                    runSpacing: 7,
                    children: [
                      _chip(
                        Icons.memory_rounded,
                        isModelLoaded ? 'YOLO READY' : 'YOLO LOADING',
                        isModelLoaded,
                      ),
                      _chip(
                        Icons.gps_fixed_rounded,
                        gpsReady ? 'GPS LOCKED' : 'GPS WAITING',
                        gpsReady,
                      ),
                      if (showBackendStatus)
                        _chip(
                          Icons.cloud_done_outlined,
                          !hasCheckedBackend
                              ? 'CHECKING API'
                              : (isBackendOnline
                                    ? 'SYNC ONLINE'
                                    : 'OFFLINE MODE'),
                          hasCheckedBackend && isBackendOnline,
                        ),
                    ],
                  ),
                  if (status.isNotEmpty && !landscape) ...[
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        const Icon(
                          Icons.info_outline_rounded,
                          size: 14,
                          color: Color(0xFF80A8C0),
                        ),
                        const SizedBox(width: 7),
                        Expanded(
                          child: Text(
                            status,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Color(0xFFAFBED1),
                              fontSize: 11,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _appearanceButton() => IconButton(
    tooltip: 'Appearance and colors',
    onPressed: onOpenAppearance,
    visualDensity: VisualDensity.compact,
    constraints: const BoxConstraints(minWidth: 40, minHeight: 40),
    style: IconButton.styleFrom(
      backgroundColor: AppearanceService.accent.withValues(alpha: .12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(
          color: AppearanceService.accent.withValues(alpha: .35),
        ),
      ),
    ),
    icon: Icon(
      Icons.palette_outlined,
      size: 19,
      color: AppearanceService.accent,
    ),
  );

  Widget _chip(IconData icon, String title, bool enabled) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 7),
    decoration: BoxDecoration(
      color: const Color(0xFF14273B),
      borderRadius: BorderRadius.circular(10),
      border: Border.all(color: Colors.white.withValues(alpha: .07)),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(
          icon,
          size: 13,
          color: enabled ? const Color(0xFF41DBB0) : const Color(0xFFFFC16B),
        ),
        const SizedBox(width: 6),
        Text(
          title,
          style: const TextStyle(
            color: Color(0xFFD6E2F1),
            fontSize: 10,
            fontWeight: FontWeight.w700,
          ),
        ),
      ],
    ),
  );
}
