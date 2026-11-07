import 'package:flutter/material.dart';

import '../models/detection_model.dart';

/// Presentation-only list. Search and sorting never change stored records.
class DetectionList extends StatefulWidget {
  final List<DetectionModel> detections;
  const DetectionList({super.key, required this.detections});

  @override
  State<DetectionList> createState() => _DetectionListState();
}

class _DetectionListState extends State<DetectionList> {
  String _search = '';
  bool _newestFirst = true;
  static const _cyan = Color(0xFF37D7E7);

  @override
  Widget build(BuildContext context) {
    final filtered =
        widget.detections
            .where(
              (d) =>
                  '${d.id} ${d.damageType} ${d.latitude} ${d.longitude} ${d.detectedAt}'
                      .toLowerCase()
                      .contains(_search.toLowerCase().trim()),
            )
            .toList()
          ..sort(
            (a, b) => _newestFirst
                ? b.detectedAt.compareTo(a.detectedAt)
                : a.detectedAt.compareTo(b.detectedAt),
          );
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
          child: Column(
            children: [
              TextField(
                onChanged: (value) => setState(() => _search = value),
                textInputAction: TextInputAction.search,
                decoration: InputDecoration(
                  hintText: 'Search potholes, coordinates, record ID',
                  hintStyle: const TextStyle(fontSize: 12),
                  prefixIcon: const Icon(Icons.search_rounded, color: _cyan),
                  suffixIcon: _search.isEmpty
                      ? null
                      : IconButton(
                          tooltip: 'Clear search',
                          icon: const Icon(Icons.close, size: 18),
                          onPressed: () => setState(() => _search = ''),
                        ),
                  contentPadding: const EdgeInsets.symmetric(vertical: 13),
                ),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  const Icon(Icons.route_rounded, size: 17, color: _cyan),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      '${filtered.length} of ${widget.detections.length} records',
                      style: const TextStyle(
                        fontSize: 12,
                        color: Color(0xFFA6C2D7),
                      ),
                    ),
                  ),
                  ActionChip(
                    avatar: Icon(
                      _newestFirst ? Icons.arrow_downward : Icons.arrow_upward,
                      size: 15,
                      color: _cyan,
                    ),
                    label: Text(
                      _newestFirst ? 'Newest first' : 'Oldest first',
                      style: const TextStyle(fontSize: 11),
                    ),
                    onPressed: () =>
                        setState(() => _newestFirst = !_newestFirst),
                  ),
                ],
              ),
            ],
          ),
        ),
        if (filtered.isEmpty)
          const Padding(
            padding: EdgeInsets.all(34),
            child: Column(
              children: [
                Icon(
                  Icons.manage_search_rounded,
                  size: 44,
                  color: Color(0xFF6796B5),
                ),
                SizedBox(height: 14),
                Text(
                  'No matching detections',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
                SizedBox(height: 5),
                Text(
                  'Try another location or record ID.',
                  style: TextStyle(color: Color(0xFF94AFC4)),
                ),
              ],
            ),
          ),
        for (final d in filtered) _record(d),
        const SizedBox(height: 10),
      ],
    );
  }

  Widget _record(DetectionModel d) {
    final timestamp = d.detectedAt.toLocal();
    final confidence = d.confidence <= 1 ? d.confidence * 100 : d.confidence;
    final date =
        '${timestamp.year}-${timestamp.month.toString().padLeft(2, '0')}-${timestamp.day.toString().padLeft(2, '0')} '
        '${timestamp.hour.toString().padLeft(2, '0')}:${timestamp.minute.toString().padLeft(2, '0')}';
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 0, 16, 10),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF192D43), Color(0xFF101F32)],
        ),
        border: Border.all(color: const Color(0xFF29445C)),
        borderRadius: BorderRadius.circular(19),
      ),
      child: Padding(
        padding: const EdgeInsets.all(15),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: const Color(0x33FF6F79),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(
                    Icons.report_problem_outlined,
                    size: 20,
                    color: Color(0xFFFF8993),
                  ),
                ),
                const SizedBox(width: 11),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        d.damageType,
                        style: const TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Record #${d.id}  •  $date',
                        style: const TextStyle(
                          fontSize: 11,
                          color: Color(0xFF96B1C9),
                        ),
                      ),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 7,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0x242DDEBF),
                    borderRadius: BorderRadius.circular(11),
                  ),
                  child: Text(
                    '${confidence.toStringAsFixed(1)}%',
                    style: const TextStyle(
                      color: Color(0xFF5BE2C7),
                      fontWeight: FontWeight.w800,
                      fontSize: 12,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 13),
            const Divider(height: 1),
            const SizedBox(height: 12),
            Row(
              children: [
                const Icon(Icons.location_on_outlined, size: 16, color: _cyan),
                const SizedBox(width: 7),
                Expanded(
                  child: Text(
                    '${d.latitude.toStringAsFixed(6)}, ${d.longitude.toStringAsFixed(6)}',
                    style: const TextStyle(
                      fontSize: 12,
                      color: Color(0xFFC7D8E9),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 9),
            ClipRRect(
              borderRadius: BorderRadius.circular(5),
              child: LinearProgressIndicator(
                value: (confidence / 100).clamp(0, 1).toDouble(),
                minHeight: 4,
                backgroundColor: const Color(0xFF283B50),
                color: _cyan,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
