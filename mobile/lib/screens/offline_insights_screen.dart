import 'package:flutter/material.dart';

import '../services/local_insights_service.dart';
import '../services/api_service.dart';

import 'dart:async';

import '../widgets/glass/glass_surface.dart';

class OfflineInsightsScreen extends StatefulWidget {
  const OfflineInsightsScreen({super.key});

  @override
  State<OfflineInsightsScreen> createState() => _OfflineInsightsScreenState();
}

class _OfflineInsightsScreenState extends State<OfflineInsightsScreen> {
  late Future<List<Map<String, dynamic>>> _records;
  String _query = '';
  Timer? _refreshTimer;

  @override
  void initState() {
    super.initState();
    _refresh();
    unawaited(_syncOnOpen());
    _refreshTimer = Timer.periodic(const Duration(seconds: 20), (_) {
      if (mounted) setState(_refresh);
    });
  }

  Future<void> _syncOnOpen() async {
    try {
      final records = await ApiService.getDetections();
      await LocalInsightsService.cacheServerRecords(records);
      if (mounted) setState(_refresh);
    } catch (_) {
      /* Offline: use on-device saved records. */
    }
  }

  @override
  void dispose() {
    _refreshTimer?.cancel();
    super.dispose();
  }

  void _refresh() {
    _records = LocalInsightsService.loadLocalRecords();
  }

  String _dateLabel(dynamic value) {
    final date = DateTime.tryParse(value?.toString() ?? '');
    if (date == null) return 'Time unavailable';
    final local = date.toLocal();
    String two(int n) => n.toString().padLeft(2, '0');
    return '${local.year}-${two(local.month)}-${two(local.day)}  ${two(local.hour)}:${two(local.minute)}';
  }

  double _confidence(dynamic raw) {
    final value = raw is num
        ? raw.toDouble()
        : double.tryParse(raw?.toString() ?? '') ?? 0.0;
    return (value > 1 ? value / 100 : value).clamp(0.0, 1.0).toDouble();
  }

  Widget _stat(String value, String label) {
    return Expanded(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            value,
            style: const TextStyle(
              fontSize: 27,
              fontWeight: FontWeight.w800,
              color: Colors.white,
            ),
          ),
          Text(
            label,
            style: const TextStyle(fontSize: 12, color: Color(0xFFC4D4DF)),
          ),
        ],
      ),
    );
  }

  Widget _recordCard(Map<String, dynamic> record) {
    final pending = record['sync_status'] == 'pending';
    final confidence = _confidence(record['confidence']);
    return GlassSurface(
      blur: false,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(
                Icons.route_rounded,
                color: Color(0xFF4CDBEE),
                size: 20,
              ),
              const SizedBox(width: 8),
              const Expanded(
                child: Text(
                  'Pothole detection',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              Text(
                pending ? '● PENDING' : '✓ SAVED',
                style: TextStyle(
                  color: pending
                      ? const Color(0xFFFFC66E)
                      : const Color(0xFF7BE5B8),
                  fontSize: 10,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Text(
            _dateLabel(record['detected_at']),
            style: const TextStyle(color: Color(0xFFC4D6E4), fontSize: 12),
          ),
          const SizedBox(height: 6),
          Text(
            'Confidence ${(confidence * 100).toStringAsFixed(1)}% · ${record['latitude'] ?? '—'}, ${record['longitude'] ?? '—'}',
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: const TextStyle(color: Color(0xFFAAC2D4), fontSize: 11),
          ),
          const SizedBox(height: 12),
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: LinearProgressIndicator(
              value: confidence,
              minHeight: 4,
              backgroundColor: Colors.white12,
              color: const Color(0xFF34D0E6),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final landscape =
        MediaQuery.of(context).orientation == Orientation.landscape;
    return Scaffold(
      backgroundColor: const Color(0xFF07121F),
      appBar: AppBar(
        title: const Text('Saved pothole insights'),
        backgroundColor: const Color(0xFF0B1C2D),
        actions: [
          IconButton(
            tooltip: 'Refresh local history',
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () {
              setState(_refresh);
              unawaited(_syncOnOpen());
            },
          ),
        ],
      ),
      body: SafeArea(
        child: FutureBuilder<List<Map<String, dynamic>>>(
          future: _records,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) {
              return const Center(child: CircularProgressIndicator());
            }
            if (snapshot.hasError) {
              return Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(
                    'Unable to read local history: ${snapshot.error}',
                    style: const TextStyle(color: Colors.white70),
                  ),
                ),
              );
            }
            final all = snapshot.data ?? <Map<String, dynamic>>[];
            final filtered = all
                .where(
                  (item) =>
                      '${item['damage_type']} ${item['detected_at']} ${item['latitude']} ${item['longitude']}'
                          .toLowerCase()
                          .contains(_query.toLowerCase()),
                )
                .toList();
            final pending = all
                .where((item) => item['sync_status'] == 'pending')
                .length;
            return LayoutBuilder(
              builder: (context, constraints) {
                final columns = landscape && constraints.maxWidth >= 700
                    ? 2
                    : 1;
                return CustomScrollView(
                  slivers: [
                    SliverPadding(
                      padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
                      sliver: SliverToBoxAdapter(
                        child: Column(
                          children: [
                            GlassSurface(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text(
                                    'ROADWATCH · LOCAL MEMORY',
                                    style: TextStyle(
                                      fontSize: 11,
                                      letterSpacing: 1.5,
                                      fontWeight: FontWeight.bold,
                                      color: Color(0xFF51D9E9),
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  const Text(
                                    'Available even offline',
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontSize: 22,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  const Text(
                                    'Saved records and pending potholes on this phone.',
                                    style: TextStyle(
                                      color: Color(0xFFB6CBD8),
                                      fontSize: 12,
                                    ),
                                  ),
                                  const SizedBox(height: 14),
                                  Row(
                                    children: [
                                      _stat('${all.length}', 'Saved locally'),
                                      _stat('$pending', 'Pending sync'),
                                    ],
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(height: 14),
                            TextField(
                              onChanged: (value) =>
                                  setState(() => _query = value),
                              style: const TextStyle(color: Colors.white),
                              decoration: InputDecoration(
                                hintText: 'Search detections',
                                hintStyle: const TextStyle(
                                  color: Color(0xFFB4CAD8),
                                ),
                                prefixIcon: const Icon(
                                  Icons.search_rounded,
                                  color: Color(0xFF8DB6C9),
                                ),
                                filled: true,
                                fillColor: const Color(0x8823374A),
                                border: OutlineInputBorder(
                                  borderRadius: BorderRadius.circular(18),
                                  borderSide: BorderSide.none,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    if (filtered.isEmpty)
                      const SliverFillRemaining(
                        hasScrollBody: false,
                        child: Center(
                          child: Text(
                            'No saved potholes on this device yet',
                            style: TextStyle(color: Color(0xFFB6CAD8)),
                          ),
                        ),
                      ),
                    if (filtered.isNotEmpty)
                      SliverPadding(
                        padding: const EdgeInsets.fromLTRB(16, 0, 16, 28),
                        sliver: SliverGrid(
                          delegate: SliverChildBuilderDelegate(
                            (context, index) => _recordCard(filtered[index]),
                            childCount: filtered.length,
                          ),
                          gridDelegate:
                              SliverGridDelegateWithFixedCrossAxisCount(
                                crossAxisCount: columns,
                                mainAxisExtent: 157,
                                crossAxisSpacing: 12,
                                mainAxisSpacing: 12,
                              ),
                        ),
                      ),
                  ],
                );
              },
            );
          },
        ),
      ),
    );
  }
}
