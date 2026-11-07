import 'package:flutter/material.dart';

import 'screens/home_screen.dart';
import 'services/appearance_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await AppearanceService.load();
  runApp(const RoadWatchApp());
}

class RoadWatchApp extends StatelessWidget {
  const RoadWatchApp({super.key});
  @override
  Widget build(BuildContext context) => ValueListenableBuilder<int>(
    valueListenable: AppearanceService.selectedTheme,
    builder: (context, selected, home) => MaterialApp(
      title: 'RoadWatch',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF07111E),
        colorScheme: ColorScheme.fromSeed(
          seedColor: AppearanceService.accents[selected],
          brightness: Brightness.dark,
          surface: const Color(0xFF101F32),
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: Color(0xFF0B1728),
          foregroundColor: Colors.white,
          centerTitle: false,
          elevation: 0,
        ),
        cardTheme: CardThemeData(
          color: const Color(0xFF14253A),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
          ),
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: const Color(0xFF14253A),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(14),
            borderSide: BorderSide.none,
          ),
        ),
        bottomSheetTheme: const BottomSheetThemeData(
          backgroundColor: Color(0xFF0B182A),
          showDragHandle: false,
        ),
        dividerTheme: const DividerThemeData(
          color: Color(0xFF243A50),
          thickness: .7,
        ),
        snackBarTheme: SnackBarThemeData(
          behavior: SnackBarBehavior.floating,
          backgroundColor: const Color(0xFF183047),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          contentTextStyle: const TextStyle(color: Colors.white),
        ),
        iconButtonTheme: IconButtonThemeData(
          style: IconButton.styleFrom(
            foregroundColor: const Color(0xFFA9C5DA),
            backgroundColor: const Color(0xFF152940),
          ),
        ),
        textTheme: ThemeData.dark().textTheme.apply(
          bodyColor: const Color(0xFFE8F3FF),
          displayColor: Colors.white,
        ),
      ),
      themeAnimationDuration: Duration.zero,
      home: home,
    ),
    child: const HomeScreen(),
  );
}
