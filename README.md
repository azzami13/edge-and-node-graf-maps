# Cimitage Graph Inspector

Developer GIS tool internal untuk memvalidasi, memvisualisasikan, men-debug, dan menguji graph
jalan (`road_nodes.geojson` + `road_edges_cleaned.geojson`) yang dipakai algoritma Dijkstra pada
project Cimitage. **Bukan bagian dari aplikasi utama Cimitage** — 100% client-side, tanpa backend,
tanpa database, tanpa library graph eksternal untuk Dijkstra.

## Menjalankan

```bash
npm install
npm run dev
```

Buka browser, lalu di sidebar kiri pilih file `road_nodes.geojson` dan `road_edges_cleaned.geojson`
lewat tombol "Load road_nodes.geojson" / "Load road_edges_cleaned.geojson", lalu klik **Load
GeoJSON**.

Contoh file kecil untuk uji cepat tersedia di folder `sample-data/` (5 edge, 6 node, termasuk satu
dead-end dan satu edge one-way).

```bash
npm run build   # production build ke folder dist/
npm run preview # preview hasil build
```

## Catatan Penting Skema Data (Hasil Analisis Sample File Anda)

1. **Koordinat sumber adalah UTM Zone 48S (EPSG:32748)**, bukan lat/lng. Transformasi ke WGS84
   dilakukan otomatis di `src/core/coordinate.ts` menggunakan `proj4`. Kalau ternyata CRS asli
   berbeda, cukup ubah konstanta `SOURCE_PROJ` di file itu — seluruh modul lain tidak perlu
   diubah karena mereka hanya bekerja di ruang meter planar.
2. **`road_edges_cleaned.geojson` tidak punya `from_node`/`to_node` eksplisit.** Topologi
   diturunkan dari `road_nodes.geojson`, di mana tiap edge punya dua baris vertex:
   `vertex_pos: 0` (titik awal) dan `vertex_pos: -1` (titik akhir), dan `node_id` yang sama
   dipakai bersama oleh semua edge yang bertemu di titik itu. Logika ini ada di
   `src/core/topology.ts` (`resolveTopology`).
3. **One-way ditentukan dari `reverse_cost < 0`** (konvensi pgRouting), didukung oleh field
   string `oneway`. Graph builder membangun adjacency directed yang menghormati aturan ini.
4. Properti OSM yang sangat lebar (~100 field) tidak semuanya di-type secara ketat — subset yang
   dipakai aplikasi punya tipe eksplisit, sisanya disimpan sebagai `rawProperties` untuk
   ditampilkan di Inspector.

## Struktur Folder

```
src/
├── core/              PURE TypeScript, tanpa React/Leaflet. Siap dipindah ke Cimitage utama.
│   ├── coordinate.ts       UTM <-> WGS84, planar & haversine distance
│   ├── parser.ts           Baca & validasi struktur dasar FeatureCollection dari File
│   ├── topology.ts         Derive from/to node per edge dari road_nodes.geojson
│   ├── graphBuilder.ts     Adjacency list (directed + undirected), degree, connected components
│   ├── priorityQueue.ts    Binary min-heap custom (dipakai Dijkstra, no library)
│   ├── dijkstra.ts         Shortest path + step history untuk animasi
│   ├── validator.ts        25 rule validasi graph
│   ├── statistics.ts       Kalkulasi metrik panel statistik
│   ├── spatialIndex.ts     Grid index untuk radius query cepat
│   └── exportGraph.ts      Export GeoJSON/CSV
├── hooks/             React hooks, thin adapter di atas core/
│   ├── useGeoJsonLoader.ts
│   ├── useGraph.ts
│   ├── useDijkstraRunner.ts   (strategi playback: run penuh dulu, lalu replay step history)
│   ├── useRadiusFilter.ts
│   ├── useMapLayers.ts
│   ├── useSelection.ts
│   └── useSearch.ts
├── components/
│   ├── sidebar/Sidebar.tsx
│   ├── map/MapView.tsx + mapRenderer.ts   (mapRenderer.ts murni Leaflet, tanpa JSX)
│   ├── inspector/  (Statistics, Detail, Search, PathInspector, Radius, Validation, Export)
│   └── status/StatusBar.tsx
├── types/graph.ts, geojson.ts
└── utils/format.ts
```

## Strategi Kunci

- **Dijkstra dari nol** memakai binary heap custom (`priorityQueue.ts`) — tidak memakai library
  graph apa pun, sesuai requirement.
- **Animasi traversal**: algoritma selalu dijalankan penuh secara sinkron dan merekam setiap
  event (`visit-node`, `relax-edge`, `finalize-node`) ke `steps[]`. Play/Pause/Reset di UI hanya
  menggeser index pemutaran array ini, tidak menjalankan ulang algoritma. Ini menghindari risiko
  UI freeze di graph besar dan membuat playback presisi/dapat di-scrub.
- **Rendering Leaflet** dipisah total dari React (`mapRenderer.ts`), dipakai lewat wrapper
  `MapView.tsx`. Pola ini memudahkan migrasi ke Cimitage utama walau shell UI-nya berbeda.
- **Radius filter** memakai grid spatial index sederhana (`spatialIndex.ts`) supaya query radius
  tidak O(n) penuh setiap kali marker digeser.

## Migrasi ke Project Utama Cimitage

Modul-modul di `src/core/` dirancang portable:
- Tidak ada import dari `react` (kecuali `mapRenderer.ts`, sengaja dipisah sebagai "core Leaflet"
  murni, tetap tanpa dependency React sama sekali).
- Semua fungsi pure, input/output tipe eksplisit, tanpa side-effect tersembunyi.
- Barrel export tersedia di `src/core/index.ts` untuk mempermudah re-export saat dipindah.

Untuk memindahkan: copy folder `core/` (dan `types/graph.ts`, `types/geojson.ts`) langsung ke
project Cimitage utama, lalu bangun UI/hook layer baru sesuai kebutuhan aplikasi utama (bisa
reuse hooks di `hooks/` sebagai referensi pola, tapi mungkin perlu disesuaikan dengan state
management aplikasi utama seperti Redux/Zustand kalau dipakai di sana).

## Keterbatasan & Optimasi Lanjutan (Tahap 12, belum diimplementasikan)

- Untuk graph sangat besar (>20rb node), disarankan: pindahkan `runDijkstra` ke Web Worker, dan
  ganti Leaflet renderer dari SVG (`L.Path`) ke `L.canvas()` (tinggal ubah satu parameter di
  `MapRenderer` constructor).
- `computeComponents` di `graphBuilder.ts` memakai BFS iteratif berbasis array-as-stack agar
  aman untuk graph besar (tidak rekursif), tapi belum di-batch/di-chunk.
- FPS pada Status Bar saat ini adalah nilai estimasi statis; untuk pengukuran FPS real perlu
  `requestAnimationFrame` loop terpisah, belum diimplementasikan agar tidak menambah overhead
  render yang tidak perlu di tahap ini.
