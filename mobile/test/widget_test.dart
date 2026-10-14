import 'package:flutter_test/flutter_test.dart';

import 'package:mobile/main.dart';

void main() {
  testWidgets('RoadWatch app loads', (WidgetTester tester) async {
    await tester.pumpWidget(const RoadWatchApp());

    expect(find.text('RoadWatch'), findsOneWidget);
  });
}