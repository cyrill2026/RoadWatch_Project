import '../services/appearance_service.dart';

import 'dart:convert';
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../services/api_service.dart';
import '../services/gps_service.dart';
import '../services/offline_detection_service.dart';

/// RoadWatch map of automatically recorded potholes.
/// Red pins are synchronized; orange pins are queued locally.
class PotholeMapScreen extends StatefulWidget {
  const PotholeMapScreen({super.key});

  @override
  State<PotholeMapScreen> createState() => _PotholeMapScreenState();
}

class _PotholeMapScreenState extends State<PotholeMapScreen> {
  static const _cacheKey = 'roadwatch_map_synced_cache_v1';
  static const _fallbackCenter = LatLng(9.1227, 125.5348); // Cabadbaran
  final MapController _controller = MapController();
  final List<_MapPin> _pins = [];
  bool _loading = true;
  bool _backendAvailable = false;
  bool _showTiles = true;
  String? _error;
  LatLng? _currentLocation;

  @override
  void initState() {
    super.initState();
    _refresh();
  }

  static double? _coordinate(dynamic value) =>
      value is num ? value.toDouble() : double.tryParse('$value');

  List<_MapPin> _decodeRecords(
    Iterable<dynamic> records, {
    required bool pending,
  }) {
    final pins = <_MapPin>[];
    for (final item in records) {
      if (item is! Map) {
        continue;
      }
      final row = Map<String, dynamic>.from(item);
      final lat = _coordinate(row['latitude']);
      final lon = _coordinate(row['longitude']);
      if (lat == null ||
          lon == null ||
          lat < -90 ||
          lat > 90 ||
          lon < -180 ||
          lon > 180) {
        continue;
      }
      final id =
          (pending ? row['local_id'] : row['id'])?.toString() ?? '$lat,$lon';
      pins.add(
        _MapPin(
          id: id,
          point: LatLng(lat, lon),
          pending: pending,
          type: row['damage_type']?.toString() ?? 'Pothole',
          confidence: _coordinate(row['confidence']),
          detectedAt: row['detected_at']?.toString(),
        ),
      );
    }
    return pins;
  }

  Future<void> _refresh() async {
    if (!mounted) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    List<dynamic> synced = [];
    List<Map<String, dynamic>> pending = [];
    SharedPreferences? prefs;
    try {
      prefs = await SharedPreferences.getInstance();
      final cached = prefs.getString(_cacheKey);
      if (cached != null) {
        final decoded = jsonDecode(cached);
        if (decoded is List) synced = decoded;
      }
    } catch (_) {
      /* Continue with local queue if cache is corrupt. */
    }
    try {
      pending = await OfflineDetectionService.getPendingDetections();
    } catch (e) {
      if (mounted) setState(() => _error = 'Local queue unavailable: $e');
    }
    if (!mounted) return;
    setState(() {
      _pins
        ..clear()
        ..addAll(_decodeRecords(synced, pending: false))
        ..addAll(_decodeRecords(pending, pending: true));
      _loading = false;
      _backendAvailable = false;
    });
    // Do not delay offline markers while waiting for backend connection.
    try {
      final fresh = await ApiService.getDetections().timeout(
        const Duration(seconds: 8),
      );
      if (prefs != null) {
        await prefs.setString(_cacheKey, jsonEncode(fresh));
      }
      try {
        pending = await OfflineDetectionService.getPendingDetections();
      } catch (_) {
        /* Keep previously loaded pending markers. */
      }
      if (!mounted) return;
      setState(() {
        _pins
          ..clear()
          ..addAll(_decodeRecords(fresh, pending: false))
          ..addAll(_decodeRecords(pending, pending: true));
        _backendAvailable = true;
      });
    } catch (_) {
      // Cached backend tags and the local pending queue remain available.
    }
  }

  Future<void> _locate() async {
    try {
      final Position pos = await GpsService.getCurrentLocation();
      if (!mounted) return;
      final point = LatLng(pos.latitude, pos.longitude);
      setState(() => _currentLocation = point);
      _controller.move(point, 16);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text('GPS unavailable: $e')));
    }
  }

  void _showPin(_MapPin pin) {
    final confidence = pin.confidence == null
        ? null
        : (pin.confidence! <= 1 ? pin.confidence! * 100 : pin.confidence!);
    final tint = pin.pending
        ? const Color(0xFFFFB95F)
        : const Color(0xFF4EE2BF);
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (context) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(22, 8, 22, 28),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: tint.withValues(alpha: .12),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Icon(Icons.location_on_rounded, color: tint),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          pin.type,
                          style: const TextStyle(
                            fontSize: 21,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          pin.pending
                              ? 'PENDING SYNCHRONIZATION'
                              : 'SYNCED TO SERVER',
                          style: TextStyle(
                            color: tint,
                            letterSpacing: 1,
                            fontSize: 10,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 23),
              _detailRow(
                Icons.pin_drop_outlined,
                'GPS COORDINATES',
                '${pin.point.latitude.toStringAsFixed(6)}, ${pin.point.longitude.toStringAsFixed(6)}',
              ),
              if (confidence != null)
                _detailRow(
                  Icons.verified_outlined,
                  'MODEL CONFIDENCE',
                  '${confidence.toStringAsFixed(1)}%',
                ),
              if (pin.detectedAt != null)
                _detailRow(
                  Icons.schedule_rounded,
                  'DETECTED AT',
                  pin.detectedAt!,
                ),
              _detailRow(Icons.tag_rounded, 'RECORD ID', pin.id),
              const SizedBox(height: 10),
              Text(
                pin.pending
                    ? 'This record is stored locally until synchronization succeeds.'
                    : 'This record is stored on the RoadWatch backend.',
                style: const TextStyle(fontSize: 12, color: Color(0xFF9DB5CA)),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _detailRow(IconData icon, String label, String value) => Padding(
    padding: const EdgeInsets.only(bottom: 13),
    child: Container(
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: const Color(0xFF152A40),
        borderRadius: BorderRadius.circular(15),
      ),
      child: Row(
        children: [
          Icon(icon, size: 19, color: const Color(0xFF42CFE7)),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    fontSize: 10,
                    letterSpacing: 1.1,
                    color: Color(0xFF90AAC1),
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                SelectableText(
                  value,
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
              ],
            ),
          ),
        ],
      ),
    ),
  );

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final pendingCount = _pins.where((p) => p.pending).length;
    final center =
        _currentLocation ??
        (_pins.isNotEmpty ? _pins.first.point : _fallbackCenter);
    return Scaffold(
      appBar: AppBar(
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'RoadWatch Map',
              style: TextStyle(fontWeight: FontWeight.w800, fontSize: 19),
            ),
            Text(
              'ROAD INTELLIGENCE',
              style: TextStyle(
                fontSize: 9,
                letterSpacing: 2,
                color: Color(0xFF71BDCC),
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Show or hide online road tiles',
            onPressed: () => setState(() => _showTiles = !_showTiles),
            icon: Icon(_showTiles ? Icons.layers : Icons.layers_clear),
          ),
          IconButton(
            tooltip: 'Refresh map records',
            onPressed: _loading ? null : _refresh,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: Stack(
        children: [
          FlutterMap(
            mapController: _controller,
            options: MapOptions(initialCenter: center, initialZoom: 14),
            children: [
              if (_showTiles)
                TileLayer(
                  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                  userAgentPackageName: 'com.roadwatch.app',
                ),
              MarkerLayer(
                markers: [
                  for (final pin in _pins)
                    Marker(
                      point: pin.point,
                      width: 46,
                      height: 46,
                      child: IconButton(
                        tooltip: pin.pending
                            ? 'Pending pothole'
                            : 'Saved pothole',
                        onPressed: () => _showPin(pin),
                        icon: Icon(
                          Icons.location_on_rounded,
                          size: 38,
                          color: pin.pending
                              ? const Color(0xFFFFBA60)
                              : const Color(0xFFFF6F84),
                        ),
                      ),
                    ),
                  if (_currentLocation != null)
                    Marker(
                      point: _currentLocation!,
                      width: 40,
                      height: 40,
                      child: const Icon(
                        Icons.my_location,
                        color: Colors.blue,
                        size: 30,
                      ),
                    ),
                ],
              ),
              if (_showTiles)
                const RichAttributionWidget(
                  attributions: [
                    TextSourceAttribution('OpenStreetMap contributors'),
                  ],
                ),
            ],
          ),
          Positioned(
            top: 12,
            left: 12,
            right: 12,
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          Icons.route_rounded,
                          color: AppearanceService.accent,
                          size: 19,
                        ),
                        const SizedBox(width: 9),
                        Expanded(
                          child: Text(
                            '${_pins.length} road detections',
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 16,
                            ),
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: const Color(0x33FFA93B),
                            borderRadius: BorderRadius.circular(30),
                          ),
                          child: Text(
                            '$pendingCount pending',
                            style: const TextStyle(
                              color: Color(0xFFFFBD68),
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 7),
                    Text(
                      _backendAvailable
                          ? 'Online: live backend records'
                          : 'Offline: cached + pending records',
                      style: const TextStyle(fontSize: 12),
                    ),
                    const Padding(
                      padding: EdgeInsets.only(top: 7),
                      child: Row(
                        children: [
                          Icon(
                            Icons.location_on,
                            color: Color(0xFFFF6279),
                            size: 15,
                          ),
                          Text(' Synced', style: TextStyle(fontSize: 11)),
                          SizedBox(width: 16),
                          Icon(
                            Icons.location_on,
                            color: Color(0xFFFFB34E),
                            size: 15,
                          ),
                          Text(' Pending', style: TextStyle(fontSize: 11)),
                        ],
                      ),
                    ),
                    if (!_backendAvailable)
                      const Text(
                        'Map tiles require internet unless tiles have been cached separately.',
                        style: TextStyle(fontSize: 11),
                      ),
                    if (_error != null)
                      Text(
                        _error!,
                        style: const TextStyle(color: Colors.red, fontSize: 11),
                      ),
                  ],
                ),
              ),
            ),
          ),
          if (_loading)
            const Center(
              child: Card(
                child: Padding(
                  padding: EdgeInsets.symmetric(horizontal: 20, vertical: 15),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                      SizedBox(width: 12),
                      Text('Updating road intelligence…'),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
      floatingActionButton: FloatingActionButton.small(
        onPressed: _locate,
        tooltip: 'Center on current GPS location',
        backgroundColor: AppearanceService.accent,
        foregroundColor: const Color(0xFF07111E),
        child: const Icon(Icons.my_location),
      ),
    );
  }
}

class _MapPin {
  final String id;
  final LatLng point;
  final bool pending;
  final String type;
  final double? confidence;
  final String? detectedAt;
  const _MapPin({
    required this.id,
    required this.point,
    required this.pending,
    required this.type,
    this.confidence,
    this.detectedAt,
  });
}
