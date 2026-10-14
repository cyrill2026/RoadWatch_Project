// ============================================================
// RoadWatch — Camera Status Overlay
// File: lib/widgets/camera/camera_status_overlay.dart
// ============================================================

import 'package:flutter/material.dart';

class CameraStatusOverlay extends StatelessWidget {
  final bool isLiveDetection;
  final bool isModelLoaded;
  final String locationStatus;
  final String modelStatus;
  final String status;

  // ============================================================
  // BACKEND CONNECTIVITY STATUS
  // ============================================================

  final bool showBackendStatus;
  final bool hasCheckedBackend;
  final bool isBackendOnline;

  const CameraStatusOverlay({
    super.key,
    required this.isLiveDetection,
    required this.isModelLoaded,
    required this.locationStatus,
    required this.modelStatus,
    required this.status,

    // Optional for now so HomeScreen continues compiling
    // until the next one-file wiring step.
    this.showBackendStatus = false,
    this.hasCheckedBackend = false,
    this.isBackendOnline = false,
  });

  @override
  Widget build(BuildContext context) {
    final gpsAvailable =
        locationStatus.startsWith(
      'Latitude:',
    );

    final isLandscape =
        MediaQuery.of(context)
                .orientation ==
            Orientation.landscape;

    return SafeArea(
      child: Padding(
        padding:
            EdgeInsets.fromLTRB(
          isLandscape ? 10 : 14,
          isLandscape ? 6 : 12,
          isLandscape ? 10 : 14,
          0,
        ),
        child:
            isLandscape
                ? _buildLandscapeLayout(
                    gpsAvailable,
                  )
                : _buildPortraitLayout(
                    gpsAvailable,
                  ),
      ),
    );
  }

  // ============================================================
  // PORTRAIT LAYOUT
  // ============================================================

  Widget _buildPortraitLayout(
    bool gpsAvailable,
  ) {
    return Column(
      crossAxisAlignment:
          CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment:
              CrossAxisAlignment.start,
          children: [
            Expanded(
              child:
                  _buildHeaderPanel(
                isLandscape:
                    false,
              ),
            ),

            const SizedBox(
              width: 8,
            ),

            _buildLiveReadyPanel(
              isLandscape:
                  false,
            ),
          ],
        ),

        const SizedBox(
          height: 8,
        ),

        Row(
          children: [
            _buildStatusChip(
              icon:
                  Icons.memory_rounded,
              label:
                  'YOLO',
              value:
                  isModelLoaded
                      ? 'READY'
                      : 'LOADING',
              isReady:
                  isModelLoaded,
              isLandscape:
                  false,
            ),

            const SizedBox(
              width: 7,
            ),

            _buildStatusChip(
              icon:
                  Icons
                      .location_on_rounded,
              label:
                  'GPS',
              value:
                  gpsAvailable
                      ? 'ACTIVE'
                      : 'WAITING',
              isReady:
                  gpsAvailable,
              isLandscape:
                  false,
            ),
          ],
        ),

        const SizedBox(
          height: 8,
        ),

        _buildStatusMessage(
          isLandscape:
              false,
        ),
      ],
    );
  }

  // ============================================================
  // LANDSCAPE LAYOUT
  // ============================================================

  Widget _buildLandscapeLayout(
    bool gpsAvailable,
  ) {
    return Column(
      mainAxisSize:
          MainAxisSize.min,
      crossAxisAlignment:
          CrossAxisAlignment.start,
      children: [
        Row(
          crossAxisAlignment:
              CrossAxisAlignment.center,
          children: [
            Expanded(
              child:
                  _buildHeaderPanel(
                isLandscape:
                    true,
              ),
            ),

            const SizedBox(
              width: 6,
            ),

            _buildLiveReadyPanel(
              isLandscape:
                  true,
            ),
          ],
        ),

        const SizedBox(
          height: 5,
        ),

        Row(
          crossAxisAlignment:
              CrossAxisAlignment.center,
          children: [
            _buildStatusChip(
              icon:
                  Icons.memory_rounded,
              label:
                  'YOLO',
              value:
                  isModelLoaded
                      ? 'READY'
                      : 'LOADING',
              isReady:
                  isModelLoaded,
              isLandscape:
                  true,
            ),

            const SizedBox(
              width: 5,
            ),

            _buildStatusChip(
              icon:
                  Icons
                      .location_on_rounded,
              label:
                  'GPS',
              value:
                  gpsAvailable
                      ? 'ACTIVE'
                      : 'WAITING',
              isReady:
                  gpsAvailable,
              isLandscape:
                  true,
            ),

            const SizedBox(
              width: 6,
            ),

            Expanded(
              child:
                  _buildStatusMessage(
                isLandscape:
                    true,
              ),
            ),
          ],
        ),
      ],
    );
  }

  // ============================================================
  // ROADWATCH HEADER
  // ============================================================

  Widget _buildHeaderPanel({
    required bool isLandscape,
  }) {
    return _buildGlassPanel(
      isLandscape:
          isLandscape,
      padding:
          EdgeInsets.symmetric(
        horizontal:
            isLandscape
                ? 9
                : 10,
        vertical:
            isLandscape
                ? 6
                : 10,
      ),
      child: Row(
        children: [
          Container(
            width:
                isLandscape
                    ? 30
                    : 38,
            height:
                isLandscape
                    ? 30
                    : 38,
            decoration:
                BoxDecoration(
              color:
                  Colors.white
                      .withValues(
                alpha: 0.10,
              ),
              borderRadius:
                  BorderRadius
                      .circular(
                isLandscape
                    ? 9
                    : 12,
              ),
              border:
                  Border.all(
                color:
                    Colors.white
                        .withValues(
                  alpha: 0.10,
                ),
              ),
            ),
            child: Icon(
              Icons
                  .directions_car_rounded,
              color:
                  Colors.white,
              size:
                  isLandscape
                      ? 17
                      : 20,
            ),
          ),

          SizedBox(
            width:
                isLandscape
                    ? 8
                    : 10,
          ),

          Expanded(
            child: Column(
              mainAxisSize:
                  MainAxisSize.min,
              crossAxisAlignment:
                  CrossAxisAlignment
                      .start,
              children: [
                Text(
                  'ROADWATCH',
                  maxLines: 1,
                  overflow:
                      TextOverflow
                          .ellipsis,
                  style:
                      TextStyle(
                    color:
                        Colors.white,
                    fontSize:
                        isLandscape
                            ? 11
                            : 13,
                    fontWeight:
                        FontWeight
                            .w800,
                    letterSpacing:
                        isLandscape
                            ? 1.0
                            : 1.2,
                  ),
                ),

                SizedBox(
                  height:
                      isLandscape
                          ? 1
                          : 2,
                ),

                Text(
                  'Road monitoring',
                  maxLines: 1,
                  overflow:
                      TextOverflow
                          .ellipsis,
                  style:
                      TextStyle(
                    color:
                        Colors.white54,
                    fontSize:
                        isLandscape
                            ? 8
                            : 10,
                    fontWeight:
                        FontWeight
                            .w500,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ============================================================
  // LIVE / READY + BACKEND STATUS PANEL
  // ============================================================

  Widget _buildLiveReadyPanel({
    required bool isLandscape,
  }) {
    return _buildGlassPanel(
      isLandscape:
          isLandscape,
      padding:
          EdgeInsets.symmetric(
        horizontal:
            isLandscape
                ? 10
                : 12,
        vertical:
            isLandscape
                ? 9
                : 11,
      ),
      child: Row(
        mainAxisSize:
            MainAxisSize.min,
        children: [
          _buildStatusDot(
            isLiveDetection,
            isLandscape:
                isLandscape,
          ),

          SizedBox(
            width:
                isLandscape
                    ? 5
                    : 7,
          ),

          Text(
            isLiveDetection
                ? 'LIVE'
                : 'READY',
            style:
                TextStyle(
              color:
                  Colors.white,
              fontSize:
                  isLandscape
                      ? 9
                      : 10,
              fontWeight:
                  FontWeight.w800,
              letterSpacing:
                  isLandscape
                      ? 0.6
                      : 0.8,
            ),
          ),

          if (showBackendStatus) ...[
            SizedBox(
              width:
                  isLandscape
                      ? 7
                      : 9,
            ),

            Container(
              width: 1,
              height:
                  isLandscape
                      ? 13
                      : 15,
              color:
                  Colors.white
                      .withValues(
                alpha: 0.16,
              ),
            ),

            SizedBox(
              width:
                  isLandscape
                      ? 7
                      : 9,
            ),

            _buildBackendStatus(
              isLandscape:
                  isLandscape,
            ),
          ],
        ],
      ),
    );
  }

  // ============================================================
  // BACKEND ONLINE / OFFLINE INDICATOR
  // ============================================================

  Widget _buildBackendStatus({
    required bool isLandscape,
  }) {
    final String label;
    final Color color;
    final IconData icon;

    if (!hasCheckedBackend) {
      label =
          'CHECK';

      color =
          Colors.orangeAccent;

      icon =
          Icons.sync_rounded;
    } else if (isBackendOnline) {
      label =
          'ONLINE';

      color =
          Colors.greenAccent;

      icon =
          Icons.cloud_done_rounded;
    } else {
      label =
          'OFFLINE';

      color =
          Colors.redAccent;

      icon =
          Icons.cloud_off_rounded;
    }

    return Row(
      mainAxisSize:
          MainAxisSize.min,
      children: [
        Icon(
          icon,
          color:
              color,
          size:
              isLandscape
                  ? 12
                  : 13,
        ),

        SizedBox(
          width:
              isLandscape
                  ? 4
                  : 5,
        ),

        Text(
          label,
          style:
              TextStyle(
            color:
                color,
            fontSize:
                isLandscape
                    ? 8
                    : 9,
            fontWeight:
                FontWeight.w800,
            letterSpacing:
                isLandscape
                    ? 0.4
                    : 0.5,
          ),
        ),
      ],
    );
  }

  // ============================================================
  // STATUS MESSAGE
  // ============================================================

  Widget _buildStatusMessage({
    required bool isLandscape,
  }) {
    if (status
        .trim()
        .isEmpty) {
      return const SizedBox
          .shrink();
    }

    return Container(
      width:
          double.infinity,
      padding:
          EdgeInsets.symmetric(
        horizontal:
            isLandscape
                ? 9
                : 12,
        vertical:
            isLandscape
                ? 7
                : 9,
      ),
      decoration:
          BoxDecoration(
        color:
            Colors.black
                .withValues(
          alpha: 0.42,
        ),
        borderRadius:
            BorderRadius.circular(
          isLandscape
              ? 12
              : 14,
        ),
        border:
            Border.all(
          color:
              Colors.white
                  .withValues(
            alpha: 0.10,
          ),
        ),
      ),
      child: Row(
        crossAxisAlignment:
            CrossAxisAlignment
                .center,
        children: [
          Icon(
            isLiveDetection
                ? Icons.radar_rounded
                : Icons
                    .info_outline_rounded,
            color:
                isLiveDetection
                    ? Colors.redAccent
                    : Colors.white70,
            size:
                isLandscape
                    ? 13
                    : 15,
          ),

          SizedBox(
            width:
                isLandscape
                    ? 6
                    : 8,
          ),

          Expanded(
            child: Text(
              status,
              maxLines:
                  isLandscape
                      ? 1
                      : null,
              overflow:
                  isLandscape
                      ? TextOverflow
                          .ellipsis
                      : TextOverflow
                          .visible,
              style:
                  TextStyle(
                color:
                    Colors.white70,
                fontSize:
                    isLandscape
                        ? 8
                        : 9,
                fontWeight:
                    FontWeight
                        .w600,
                height:
                    isLandscape
                        ? 1.1
                        : 1.3,
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ============================================================
  // GLASS PANEL
  // ============================================================

  Widget _buildGlassPanel({
    required Widget child,
    required bool isLandscape,
    EdgeInsetsGeometry padding =
        const EdgeInsets.all(
      10,
    ),
  }) {
    return Container(
      padding:
          padding,
      decoration:
          BoxDecoration(
        color:
            Colors.black
                .withValues(
          alpha: 0.46,
        ),
        borderRadius:
            BorderRadius.circular(
          isLandscape
              ? 14
              : 18,
        ),
        border:
            Border.all(
          color:
              Colors.white
                  .withValues(
            alpha: 0.12,
          ),
        ),
        boxShadow: [
          BoxShadow(
            color:
                Colors.black
                    .withValues(
              alpha:
                  isLandscape
                      ? 0.18
                      : 0.22,
            ),
            blurRadius:
                isLandscape
                    ? 10
                    : 18,
            offset:
                Offset(
              0,
              isLandscape
                  ? 4
                  : 8,
            ),
          ),
        ],
      ),
      child:
          child,
    );
  }

  // ============================================================
  // YOLO / GPS STATUS CHIP
  // ============================================================

  Widget _buildStatusChip({
    required IconData icon,
    required String label,
    required String value,
    required bool isReady,
    required bool isLandscape,
  }) {
    return Container(
      padding:
          EdgeInsets.symmetric(
        horizontal:
            isLandscape
                ? 8
                : 10,
        vertical: 7,
      ),
      decoration:
          BoxDecoration(
        color:
            Colors.black
                .withValues(
          alpha: 0.40,
        ),
        borderRadius:
            BorderRadius.circular(
          isLandscape
              ? 12
              : 14,
        ),
        border:
            Border.all(
          color:
              Colors.white
                  .withValues(
            alpha: 0.10,
          ),
        ),
      ),
      child: Row(
        mainAxisSize:
            MainAxisSize.min,
        children: [
          Icon(
            icon,
            color:
                Colors.white70,
            size:
                isLandscape
                    ? 11
                    : 13,
          ),

          SizedBox(
            width:
                isLandscape
                    ? 4
                    : 6,
          ),

          Text(
            '$label ',
            style:
                TextStyle(
              color:
                  Colors.white54,
              fontSize:
                  isLandscape
                      ? 8
                      : 9,
              fontWeight:
                  FontWeight
                      .w700,
            ),
          ),

          Text(
            value,
            style:
                TextStyle(
              color:
                  isReady
                      ? Colors
                          .greenAccent
                      : Colors
                          .orangeAccent,
              fontSize:
                  isLandscape
                      ? 8
                      : 9,
              fontWeight:
                  FontWeight
                      .w800,
            ),
          ),
        ],
      ),
    );
  }

  // ============================================================
  // LIVE / READY STATUS DOT
  // ============================================================

  Widget _buildStatusDot(
    bool active, {
    required bool isLandscape,
  }) {
    return Container(
      width:
          isLandscape
              ? 7
              : 8,
      height:
          isLandscape
              ? 7
              : 8,
      decoration:
          BoxDecoration(
        shape:
            BoxShape.circle,
        color:
            active
                ? Colors.redAccent
                : Colors.greenAccent,
        boxShadow: [
          BoxShadow(
            color:
                active
                    ? Colors.redAccent
                    : Colors.greenAccent,
            blurRadius:
                isLandscape
                    ? 6
                    : 8,
          ),
        ],
      ),
    );
  }
}