import 'dart:ui';

import 'package:flutter/material.dart';

/// Lightweight glass panel. Blur is limited to smaller overlays; never wrap the
/// full camera view in backdrop filters.
class GlassSurface extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final double radius;
  final bool blur;
  const GlassSurface({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.radius = 22,
    this.blur = true,
  });
  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(radius),
    child: BackdropFilter(
      filter: ImageFilter.blur(sigmaX: blur ? 9 : 0, sigmaY: blur ? 9 : 0),
      child: Container(
        padding: padding,
        decoration: BoxDecoration(
          gradient: const LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xA22A4962), Color(0x72112134)],
          ),
          border: Border.all(color: const Color(0x5A9AC5DA), width: .7),
          borderRadius: BorderRadius.circular(radius),
        ),
        child: child,
      ),
    ),
  );
}

class BreathingStatus extends StatefulWidget {
  final String label;
  final Color color;
  const BreathingStatus({super.key, required this.label, required this.color});
  @override
  State<BreathingStatus> createState() => _BreathingStatusState();
}

class _BreathingStatusState extends State<BreathingStatus>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1500),
  )..repeat();
  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    if (reduceMotion) return _indicator(0.0);
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, _) => _indicator(_controller.value),
    );
  }

  Widget _indicator(double phase) {
    final live = widget.label.toUpperCase() == 'LIVE';
    final intensity = (1 - (2 * phase - 1).abs());
    final color = widget.color;
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          width: live ? 20 : 14,
          height: 20,
          child: Stack(
            alignment: Alignment.center,
            children: [
              if (live)
                Container(
                  width: 9 + 11 * phase,
                  height: 9 + 11 * phase,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: color.withValues(alpha: .60 * (1 - phase)),
                      width: 1.5,
                    ),
                  ),
                ),
              Container(
                width: 7,
                height: 7,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: color,
                  boxShadow: [
                    BoxShadow(
                      color: color.withValues(alpha: .25 + .55 * intensity),
                      blurRadius: 5 + 9 * intensity,
                      spreadRadius: intensity * 1.3,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(width: 5),
        Text(
          widget.label,
          style: TextStyle(
            fontSize: 10,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.1,
            color: color,
          ),
        ),
      ],
    );
  }
}
