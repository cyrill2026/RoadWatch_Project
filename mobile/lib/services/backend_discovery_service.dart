
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:bonsoir/bonsoir.dart';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

// ============================================================
// ROADWATCH — AUTOMATIC BACKEND DISCOVERY
//
// Primary method:
//   mDNS / Bonsoir
//
// Fallback method:
//   Local Wi-Fi IPv4 subnet discovery
//
// No fixed laptop IP address is required.
//
// Existing FastAPI endpoints and detection logic are preserved.
// ============================================================

class BackendDiscoveryService {

  static const String serviceType = '_roadwatch._tcp';

  static const String serviceName = 'RoadWatch API';

  static const int backendPort = 8000;

  static const Duration discoveryTimeout =
      Duration(seconds: 8);

  static const Duration connectionTimeout =
      Duration(seconds: 2);

  static const Duration scanTimeout =
      Duration(milliseconds: 600);

  static const int maxConcurrentChecks = 24;

  // ==========================================================
  // VERIFY ROADWATCH BACKEND
  // ==========================================================

  static Future<bool> verifyBackend(
    Uri baseUri,
  ) async {

    try {

      final response = await http.get(
        baseUri.resolve('/'),
        headers: {
          'Accept': 'application/json',
        },
      ).timeout(connectionTimeout);

      if (response.statusCode != 200) {
        return false;
      }

      final decoded = jsonDecode(response.body);

      return decoded is Map &&
          decoded['message'] ==
              'RoadWatch API is running!';

    } catch (_) {

      return false;
    }
  }

  // ==========================================================
  // MAIN AUTOMATIC DISCOVERY
  // ==========================================================

  static Future<Uri?> discoverBackend() async {

    debugPrint(
      '[RoadWatch] Starting automatic backend discovery...',
    );

    // --------------------------------------------------------
    // METHOD 1: mDNS
    // --------------------------------------------------------

    final mdnsBackend = await _discoverUsingMdns();

    if (mdnsBackend != null) {

      debugPrint(
        '[RoadWatch] Connected using mDNS: $mdnsBackend',
      );

      return mdnsBackend;
    }

    // --------------------------------------------------------
    // METHOD 2: LOCAL NETWORK FALLBACK
    // --------------------------------------------------------

    debugPrint(
      '[RoadWatch] mDNS unavailable. '
      'Trying local network discovery...',
    );

    final localBackend =
        await _discoverUsingLocalNetwork();

    if (localBackend != null) {

      debugPrint(
        '[RoadWatch] Connected using local network: '
        '$localBackend',
      );

      return localBackend;
    }

    debugPrint(
      '[RoadWatch] No reachable backend found.',
    );

    return null;
  }

  // ==========================================================
  // METHOD 1: BONSOIR DISCOVERY
  // ==========================================================

  static Future<Uri?> _discoverUsingMdns() async {

    final discovery = BonsoirDiscovery(
      type: serviceType,
    );

    StreamSubscription<BonsoirDiscoveryEvent>?
        subscription;

    final result = Completer<Uri?>();

    try {

      debugPrint(
        '[RoadWatch] Searching using mDNS...',
      );

      await discovery.initialize();

      subscription = discovery.eventStream!.listen(
        (event) {

          debugPrint(
            '[RoadWatch] Discovery event: '
            '${event.runtimeType}',
          );

          // --------------------------------------------------
          // SERVICE FOUND
          // --------------------------------------------------

          if (
            event is BonsoirDiscoveryServiceFoundEvent
          ) {

            final service = event.service;

            if (
              !service.name.startsWith(serviceName)
            ) {
              return;
            }

            debugPrint(
              '[RoadWatch] Service found: '
              '${service.name}',
            );

            unawaited(
              service.resolve(
                discovery.serviceResolver,
              ).catchError(
                (Object error) {

                  debugPrint(
                    '[RoadWatch] Resolution error: $error',
                  );
                },
              ),
            );
          }

          // --------------------------------------------------
          // SERVICE RESOLVED
          // --------------------------------------------------

          if (
            event is BonsoirDiscoveryServiceResolvedEvent
          ) {

            final service = event.service;

            if (
              !service.name.startsWith(serviceName)
            ) {
              return;
            }

            debugPrint(
              '[RoadWatch] Service resolved: '
              '${service.name}',
            );

            for (
              final address
              in service.hostAddresses
            ) {

              final parsedAddress =
                  InternetAddress.tryParse(address);

              if (
                parsedAddress == null ||
                parsedAddress.type !=
                    InternetAddressType.IPv4
              ) {
                continue;
              }

              final candidate = Uri(
                scheme: 'http',
                host: address,
                port: service.port,
              );

              debugPrint(
                '[RoadWatch] Checking mDNS candidate: '
                '$candidate',
              );

              unawaited(
                verifyBackend(candidate).then(
                  (connected) {

                    if (
                      connected &&
                      !result.isCompleted
                    ) {

                      result.complete(candidate);
                    }
                  },
                ),
              );
            }
          }
        },
        onError: (Object error) {

          debugPrint(
            '[RoadWatch] Discovery stream error: '
            '$error',
          );
        },
      );

      await discovery.start();

      return await result.future.timeout(
        discoveryTimeout,
        onTimeout: () => null,
      );

    } catch (error) {

      debugPrint(
        '[RoadWatch] mDNS error: $error',
      );

      return null;

    } finally {

      await subscription?.cancel();

      try {

        if (
          discovery.isReady &&
          !discovery.isStopped
        ) {

          await discovery.stop();
        }

      } catch (error) {

        debugPrint(
          '[RoadWatch] Discovery cleanup: $error',
        );
      }
    }
  }

  // ==========================================================
  // METHOD 2: LOCAL NETWORK DISCOVERY
  // ==========================================================

  static Future<Uri?> _discoverUsingLocalNetwork()
      async {

    try {

      final interfaces =
          await NetworkInterface.list(
        type: InternetAddressType.IPv4,
        includeLoopback: false,
      );

      final prefixes = <String>{};

      final ownAddresses = <String>{};

      // ------------------------------------------------------
      // FIND THE PHONE'S LOCAL WI-FI NETWORK
      // ------------------------------------------------------

      for (final networkInterface in interfaces) {

        final interfaceName =
            networkInterface.name.toLowerCase();

        debugPrint(
          '[RoadWatch] Network interface: '
          '${networkInterface.name}',
        );

        // Exclude cellular interfaces, VPN tunnels,
        // and unrelated virtual network interfaces.
        //
        // Android Wi-Fi / hotspot interface names
        // can differ between phone manufacturers.

        final isLocalInterface =
            interfaceName.contains('wlan') ||
            interfaceName.contains('wifi') ||
            interfaceName.startsWith('ap') ||
            interfaceName.contains('swlan') ||
            interfaceName.contains('softap') ||
            interfaceName.contains('bridge');

        if (!isLocalInterface) {
          continue;
        }

        for (
          final address
          in networkInterface.addresses
        ) {

          final ip = address.address;

          debugPrint(
            '[RoadWatch] Local interface IP: $ip',
          );

          final parts = ip.split('.');

          if (parts.length != 4) {
            continue;
          }

          final octets = parts
              .map(int.tryParse)
              .toList();

          if (octets.any(
            (value) => value == null,
          )) {
            continue;
          }

          final a = octets[0]!;
          final b = octets[1]!;

          // Only inspect RFC 1918 private IPv4 networks.

          final isPrivate =
              a == 10 ||
              (a == 172 && b >= 16 && b <= 31) ||
              (a == 192 && b == 168);

          if (!isPrivate) {
            continue;
          }

          ownAddresses.add(ip);

          final prefix =
              '${parts[0]}.${parts[1]}.${parts[2]}';

          prefixes.add(prefix);

          debugPrint(
            '[RoadWatch] Local network detected: '
            '$prefix.0/24',
          );
        }
      }

      if (prefixes.isEmpty) {

        debugPrint(
          '[RoadWatch] No usable Wi-Fi IPv4 '
          'interface found.',
        );

        return null;
      }

      // ------------------------------------------------------
      // GENERATE LOCAL NETWORK CANDIDATES
      // ------------------------------------------------------

      final candidates = <Uri>[];

      for (final prefix in prefixes) {

        for (
          var host = 1;
          host <= 254;
          host++
        ) {

          final address = '$prefix.$host';

          // Do not probe the phone's own address.

          if (ownAddresses.contains(address)) {
            continue;
          }

          candidates.add(
            Uri(
              scheme: 'http',
              host: address,
              port: backendPort,
            ),
          );
        }
      }

      debugPrint(
        '[RoadWatch] Checking '
        '${candidates.length} local candidates...',
      );

      // ------------------------------------------------------
      // DISCOVER THE BACKEND USING BOUNDED CONCURRENCY
      // ------------------------------------------------------

      final client = http.Client();

      try {

        final found = Completer<Uri?>();

        var nextCandidate = 0;

        Future<void> worker() async {

          while (
            !found.isCompleted &&
            nextCandidate < candidates.length
          ) {

            final candidate =
                candidates[nextCandidate++];

            try {

              final response = await client.get(
                candidate.resolve('/'),
                headers: {
                  'Accept': 'application/json',
                },
              ).timeout(scanTimeout);

              if (response.statusCode != 200) {
                continue;
              }

              final decoded =
                  jsonDecode(response.body);

              final isRoadWatch =
                  decoded is Map &&
                  decoded['message'] ==
                      'RoadWatch API is running!';

              if (
                isRoadWatch &&
                !found.isCompleted
              ) {

                debugPrint(
                  '[RoadWatch] Backend found: '
                  '$candidate',
                );

                found.complete(candidate);
              }

            } catch (_) {

              // Unreachable addresses are expected.
              // Continue checking the local network.
            }
          }
        }

        await Future.wait(
          List.generate(
            maxConcurrentChecks,
            (_) => worker(),
          ),
        );

        if (found.isCompleted) {

          return await found.future;
        }

        return null;

      } finally {

        client.close();
      }

    } catch (error) {

      debugPrint(
        '[RoadWatch] Local network discovery error: '
        '$error',
      );

      return null;
    }
  }
}