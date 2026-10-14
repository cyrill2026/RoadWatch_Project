// ============================================================
// RoadWatch — Camera Controls
// File: lib/widgets/camera/camera_controls.dart
// ============================================================

import 'package:flutter/material.dart';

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

  @override
  Widget build(BuildContext context) {
    final mediaQuery =
        MediaQuery.of(context);

    final isLandscape =
        mediaQuery.orientation ==
            Orientation.landscape;

    return SafeArea(
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          isLandscape ? 12 : 14,
          0,
          isLandscape ? 12 : 14,
          isLandscape ? 5 : 16,
        ),
        child: _buildResponsiveGroup(
          context: context,
          isLandscape: isLandscape,
          child: Column(
            mainAxisSize:
                MainAxisSize.min,
            children: [
              // ==================================================
              // RUN DETECTION
              // ==================================================

              _buildMainButton(
                icon:
                    Icons.radar_rounded,
                label:
                    isDetecting
                        ? 'ANALYZING...'
                        : 'RUN DETECTION',
                onPressed:
                    isDetecting ||
                            isLiveDetection
                        ? null
                        : onSingleDetection,
                isLandscape:
                    isLandscape,
              ),

              SizedBox(
                height:
                    isLandscape
                        ? 3
                        : 9,
              ),

              // ==================================================
              // LIVE DETECTION
              // ==================================================

              _buildLiveButton(
                isLandscape:
                    isLandscape,
              ),

              SizedBox(
                height:
                    isLandscape
                        ? 3
                        : 10,
              ),

              // ==================================================
              // SAVE / HISTORY / STATS
              // ==================================================

              Row(
                children: [
                  Expanded(
                    child:
                        _buildGlassButton(
                      icon:
                          Icons.save_rounded,
                      label:
                          isAutomaticallySaving
                              ? 'SAVING'
                              : 'SAVE',
                      onPressed:
                          isAutomaticallySaving
                              ? null
                              : onSaveDetection,
                      isLandscape:
                          isLandscape,
                    ),
                  ),

                  SizedBox(
                    width:
                        isLandscape
                            ? 5
                            : 8,
                  ),

                  Expanded(
                    child:
                        _buildGlassButton(
                      icon:
                          Icons.history_rounded,
                      label:
                          'HISTORY',
                      onPressed:
                          onHistory,
                      isLandscape:
                          isLandscape,
                    ),
                  ),

                  SizedBox(
                    width:
                        isLandscape
                            ? 5
                            : 8,
                  ),

                  Expanded(
                    child:
                        _buildGlassButton(
                      icon:
                          Icons.analytics_rounded,
                      label:
                          'STATS',
                      onPressed:
                          onStatistics,
                      isLandscape:
                          isLandscape,
                    ),
                  ),
                  SizedBox(width: isLandscape ? 5 : 8),
                  Expanded(
                    child: _buildGlassButton(
                      icon: Icons.map_rounded,
                      label: 'MAP',
                      onPressed: onMap,
                      isLandscape: isLandscape,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ============================================================
  // RESPONSIVE CONTROL GROUP
  // ============================================================
  //
  // Portrait:
  // Keeps the original full-width RoadWatch control appearance.
  //
  // Landscape:
  // Restricts the controls to a compact centered panel so the
  // camera/video remains the dominant part of the screen.
  //
  // ============================================================

  Widget _buildResponsiveGroup({
    required BuildContext context,
    required bool isLandscape,
    required Widget child,
  }) {
    if (!isLandscape) {
      return child;
    }

    final screenWidth =
        MediaQuery.of(context)
            .size
            .width;

    final controlWidth =
        (screenWidth * 0.38)
            .clamp(
              300.0,
              380.0,
            )
            .toDouble();

    return Align(
      alignment:
          Alignment.bottomCenter,
      heightFactor: 1,
      child: SizedBox(
        width: controlWidth,
        child: child,
      ),
    );
  }

  // ============================================================
  // RUN DETECTION BUTTON
  // ============================================================

  Widget _buildMainButton({
    required IconData icon,
    required String label,
    required VoidCallback? onPressed,
    required bool isLandscape,
  }) {
    final enabled =
        onPressed != null;

    return GestureDetector(
      onTap:
          enabled
              ? onPressed
              : null,
      child: AnimatedOpacity(
        duration:
            const Duration(
          milliseconds: 180,
        ),
        opacity:
            enabled
                ? 1.0
                : 0.45,
        child: Container(
          width:
              double.infinity,
          height:
              isLandscape
                  ? 38
                  : 58,
          decoration:
              BoxDecoration(
            color:
                Colors.black
                    .withValues(
              alpha: 0.52,
            ),
            borderRadius:
                BorderRadius
                    .circular(
              isLandscape
                  ? 15
                  : 20,
            ),
            border:
                Border.all(
              color:
                  Colors.white
                      .withValues(
                alpha: 0.14,
              ),
            ),
            boxShadow: [
              BoxShadow(
                color:
                    Colors.black
                        .withValues(
                  alpha: 0.28,
                ),
                blurRadius:
                    isLandscape
                        ? 10
                        : 20,
                offset:
                    Offset(
                  0,
                  isLandscape
                      ? 3
                      : 9,
                ),
              ),
            ],
          ),
          child: Row(
            mainAxisAlignment:
                MainAxisAlignment
                    .center,
            children: [
              Container(
                width:
                    isLandscape
                        ? 27
                        : 34,
                height:
                    isLandscape
                        ? 27
                        : 34,
                decoration:
                    BoxDecoration(
                  color:
                      Colors.white
                          .withValues(
                    alpha: 0.10,
                  ),
                  shape:
                      BoxShape.circle,
                ),
                child: Icon(
                  icon,
                  color:
                      Colors.white,
                  size:
                      isLandscape
                          ? 16
                          : 19,
                ),
              ),

              SizedBox(
                width:
                    isLandscape
                        ? 7
                        : 10,
              ),

              Text(
                label,
                style:
                    TextStyle(
                  color:
                      Colors.white,
                  fontSize:
                      isLandscape
                          ? 9.5
                          : 12,
                  fontWeight:
                      FontWeight
                          .w800,
                  letterSpacing:
                      isLandscape
                          ? 0.7
                          : 1.0,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ============================================================
  // LIVE DETECTION BUTTON
  // ============================================================

  Widget _buildLiveButton({
    required bool isLandscape,
  }) {
    final isLive =
        isLiveDetection;

    return GestureDetector(
      onTap:
          isDetecting
              ? null
              : onLiveDetection,
      child: AnimatedOpacity(
        duration:
            const Duration(
          milliseconds: 180,
        ),
        opacity:
            isDetecting
                ? 0.45
                : 1.0,
        child:
            AnimatedContainer(
          duration:
              const Duration(
            milliseconds: 220,
          ),
          width:
              double.infinity,
          height:
              isLandscape
                  ? 34
                  : 52,
          decoration:
              BoxDecoration(
            color:
                isLive
                    ? Colors.red
                        .withValues(
                        alpha:
                            0.18,
                      )
                    : Colors.black
                        .withValues(
                        alpha:
                            0.44,
                      ),
            borderRadius:
                BorderRadius
                    .circular(
              isLandscape
                  ? 14
                  : 18,
            ),
            border:
                Border.all(
              color:
                  isLive
                      ? Colors
                          .redAccent
                          .withValues(
                          alpha:
                              0.55,
                        )
                      : Colors.white
                          .withValues(
                          alpha:
                              0.11,
                        ),
            ),
            boxShadow: [
              BoxShadow(
                color:
                    Colors.black
                        .withValues(
                  alpha:
                      0.20,
                ),
                blurRadius:
                    isLandscape
                        ? 9
                        : 16,
                offset:
                    Offset(
                  0,
                  isLandscape
                      ? 3
                      : 7,
                ),
              ),
            ],
          ),
          child: Row(
            mainAxisAlignment:
                MainAxisAlignment
                    .center,
            children: [
              Container(
                width:
                    isLandscape
                        ? 24
                        : 30,
                height:
                    isLandscape
                        ? 24
                        : 30,
                decoration:
                    BoxDecoration(
                  color:
                      isLive
                          ? Colors
                              .redAccent
                              .withValues(
                              alpha:
                                  0.18,
                            )
                          : Colors.white
                              .withValues(
                              alpha:
                                  0.08,
                            ),
                  shape:
                      BoxShape.circle,
                ),
                child: Icon(
                  isLive
                      ? Icons
                          .stop_rounded
                      : Icons
                          .videocam_rounded,
                  color:
                      isLive
                          ? Colors
                              .redAccent
                          : Colors.white,
                  size:
                      isLandscape
                          ? 14
                          : 17,
                ),
              ),

              SizedBox(
                width:
                    isLandscape
                        ? 6
                        : 9,
              ),

              Text(
                isLive
                    ? 'STOP LIVE DETECTION'
                    : 'START LIVE DETECTION',
                style:
                    TextStyle(
                  color:
                      isLive
                          ? Colors
                              .redAccent
                          : Colors.white,
                  fontSize:
                      isLandscape
                          ? 8.5
                          : 10,
                  fontWeight:
                      FontWeight
                          .w800,
                  letterSpacing:
                      isLandscape
                          ? 0.6
                          : 0.9,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ============================================================
  // SECONDARY GLASS BUTTON
  // ============================================================

  Widget _buildGlassButton({
    required IconData icon,
    required String label,
    required VoidCallback? onPressed,
    required bool isLandscape,
  }) {
    final enabled =
        onPressed != null;

    return GestureDetector(
      onTap:
          enabled
              ? onPressed
              : null,
      child: AnimatedOpacity(
        duration:
            const Duration(
          milliseconds: 180,
        ),
        opacity:
            enabled
                ? 1.0
                : 0.45,
        child: Container(
          height:
              isLandscape
                  ? 34
                  : 54,
          decoration:
              BoxDecoration(
            color:
                Colors.black
                    .withValues(
              alpha: 0.46,
            ),
            borderRadius:
                BorderRadius
                    .circular(
              isLandscape
                  ? 13
                  : 17,
            ),
            border:
                Border.all(
              color:
                  Colors.white
                      .withValues(
                alpha: 0.11,
              ),
            ),
            boxShadow: [
              BoxShadow(
                color:
                    Colors.black
                        .withValues(
                  alpha: 0.20,
                ),
                blurRadius:
                    isLandscape
                        ? 8
                        : 15,
                offset:
                    Offset(
                  0,
                  isLandscape
                      ? 3
                      : 7,
                ),
              ),
            ],
          ),
          child: Column(
            mainAxisAlignment:
                MainAxisAlignment
                    .center,
            children: [
              Icon(
                icon,
                color:
                    Colors.white,
                size:
                    isLandscape
                        ? 15
                        : 18,
              ),

              SizedBox(
                height:
                    isLandscape
                        ? 1
                        : 3,
              ),

              Text(
                label,
                maxLines: 1,
                overflow:
                    TextOverflow
                        .fade,
                softWrap: false,
                style:
                    TextStyle(
                  color:
                      Colors.white70,
                  fontSize:
                      isLandscape
                          ? 6.8
                          : 8,
                  fontWeight:
                      FontWeight
                          .w800,
                  letterSpacing:
                      isLandscape
                          ? 0.4
                          : 0.7,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}