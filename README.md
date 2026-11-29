# Robot hình người — video dài (bản bàn giao để dựng bằng Blender)

Video dài đầu tiên của kênh YouTube **Hiểu Biết Công Nghệ**:
**"Robot hình người đang tiến hóa đến mức nào?"**
- 16:9 · 1920×1080 · 30 fps · **12:20** (740 s)
- 68 cảnh, 8 chương
- giọng đọc tiếng Việt (ZeroTTS, giọng `quangminh`), **không phụ đề**

Bản hiện tại được dựng bằng **Remotion + Three.js** (code trong repo này). Mục tiêu ở máy mới là **dựng lại / nâng cấp hình ảnh bằng Blender** (Cycles/EEVEE) để đẹp hơn, giữ nguyên kịch bản, giọng đọc và nhịp dựng.

`preview/robot-hinh-nguoi-720p.mp4` là bản render hiện tại để đối chiếu.

---

## 1. Yêu cầu của chủ kênh (đọc trước khi làm)

- **Ngôn ngữ:** trả lời bằng tiếng Việt.
- **Đồ họa 3D:** phải đẹp, chi tiết, giàu tính điện ảnh.
  - Camera **không được đi xuyên qua nhân vật hay vật thể**.
  - Mô hình **không được xuyên nhau** (đặc biệt các khớp tay robot, tay đâm vào ngực hoặc đầu, đồ vật cầm trên tay).
  - Không cháy sáng (vùng trắng ≥3% khung hình), không khung đen.
- **Phụ đề:** không chèn. Giọng đọc đã có sẵn.
- **Số liệu:** đã kiểm chứng (xem mục 6). Không tự thêm số liệu mới khi chưa tra web.
- **Đăng tải:** không upload hay đặt lịch YouTube khi chưa hỏi chủ kênh.

## 2. Cấu trúc repo

```
src/whatif/episodes/robot-hinh-nguoi/
  script.json    # kịch bản: 68 segment, mỗi segment có text + doc.shot + overlay (chapter/stat/card/source…)
  timeline.json  # bản đã build: start/duration (giây), audio, words[] (mốc thời gian từng từ)
src/whatif/doc/  # ENGINE của video dài (đọc kỹ)
  R01.tsx        # robot nhân vật chính R-01 (dựng thủ tục) + hàm tư thế + LOOKS (các robot tham chiếu)
  zoneHall.tsx   # nhà máy: bàn lắp ráp, dây chuyền ô tô, buồng kiểm tra kính, xưởng
  zones.tsx      # căn nhà, kho hàng, thế giới mô phỏng, triển lãm, phòng lõi AI, thành phố, địa cầu
  shots.tsx      # 1 hàm cho mỗi doc.shot → bối cảnh + camera + diễn viên theo tiến độ t∈[0,1]
  DocScene.tsx   # gắn kết + camera rig điện ảnh (cineRig) + HUD 16:9 (thẻ chương, số liệu, nguồn…)
  docKit.tsx     # camPath/orbit, texture thủ tục, DepthView
src/whatif/      # phần dùng chung (techKit, techLabDetail, techAssets, three.tsx, WhatIf.tsx…)
public/models/   # 43 model Poly Haven CC0 (glTF 1k) dùng trong video — Blender import trực tiếp được
public/hdri/     # aircraft_workshop_01 (nhà máy/kho), lebombo (căn nhà), industrial_sunset_02_puresky (thành phố)
public/textures/ # ảnh vệ tinh Trái Đất (earth_atmos_2048.jpg…)
public/whatif/voice/  # 68 file mp3 giọng đọc + .json mốc thời gian từ
public/whatif/music/robot-hinh-nguoi.wav  # nhạc nền (đặt âm lượng ~0.06)
public/whatif/sfx/    # pop / riser / whoosh / boom
tools/           # build_whatif.py, shots.mjs (render ảnh tĩnh để soát), segtimes.py, qa_video.py
tools/blender/   # pilot Blender cũ (lab_pilot.py) — tham khảo cách chuyển toạ độ Three.js → Blender
docs/            # bản nháp kịch bản ChatGPT (có cột HÌNH mô tả cảnh 3D cho từng cảnh)
preview/         # bản render hiện tại 720p để đối chiếu
```

## 3. Chạy bản Remotion hiện có (tham chiếu)

```bash
npm install
npx remotion studio                       # xem/duyệt từng cảnh
npx remotion render robot-hinh-nguoi out/robot.mp4 --concurrency=4
node tools/shots.mjs out/sheet.jpg robot-hinh-nguoi:$(python3 tools/segtimes.py robot-hinh-nguoi 0 20)   # soát nhanh ảnh tĩnh
```

Trên macOS cần `Config.setChromiumOpenGlRenderer("angle")` (đã có trong `remotion.config.ts`). Trên Linux/Windows có GPU mạnh có thể đổi sang `"egl"` hoặc mặc định.

Giọng đọc đã build sẵn, **không cần chạy lại TTS**. Nếu sửa câu thoại thì phải chạy lại `tools/build_whatif.py`; việc này cần ZeroTTS ở máy cũ.

## 4. Hướng dựng lại bằng Blender (đề xuất)

1. **Thời lượng:** dùng `timeline.json` làm "xương sống". Mỗi segment = 1 shot, `start`/`duration` tính bằng giây, 30 fps.
   Khi dựng trong Blender, đặt mỗi shot thành 1 scene, hoặc 1 đoạn trên timeline có camera riêng. Ghép âm thanh bằng VSE hoặc ffmpeg theo đúng `start`.
2. **Nội dung từng shot:**
   - đọc `src/whatif/doc/shots.tsx`, nơi có bối cảnh, keyframe camera (`camPath`/`orbit`, đơn vị mét), vị trí và tư thế robot theo t∈[0,1];
   - đọc thêm cột **HÌNH** trong `docs/gpt-script-part*.md` để hiểu ý đồ hình ảnh;
   - cảnh tham chiếu: `preview/`.
3. **Toạ độ:**
   - Three.js: y lên trên, robot nhìn về +z.
   - Blender: z lên trên. Đổi `(x, y, z)_three → (x, -z, y)_blender`; tham khảo `tools/blender/lab_pilot.py`.
4. **Robot R-01:** nên dựng lại thành rig có xương thật trong Blender. Có thể bám theo tỉ lệ trong `R01.tsx`:
   - cao ~1,75 m;
   - hông y=0,98; vai ±0,262; đùi 0,43; ống chân 0,42; bắp tay 0,31; cẳng tay 0,26;
   - vỏ trắng clearcoat, khung đen kim loại, viền khớp phát sáng `#38bdf8`, mặt kính tối có 2 đèn mắt.

   Các hàm tư thế (`walkPose`, `reachPose`, `carryPose`, `wavePose`, `stumblePose`, `idlePose`) cho góc khớp theo frame và có thể chuyển thành action.
5. **Bối cảnh:** import model glTF từ `public/models/<id>/<id>.gltf`. Vị trí và tỉ lệ từng model nằm trong `zoneHall.tsx` / `zones.tsx` (`<Model id p r s>`). Dùng đúng HDRI tương ứng.
6. **HUD / chữ đồ họa:** thẻ chương, số liệu, nguồn, tag "TÁI HIỆN 3D"… hiện đang là HTML trong `DocScene.tsx`. Có thể:
   - render nền 3D bằng Blender rồi **dùng Remotion phủ HUD lên**, cách này nhanh nhất và giữ đúng thiết kế;
   - hoặc làm lại HUD trong Blender hay phần mềm dựng.
7. **QA trước khi giao:**
   - soát 2 ảnh mỗi cảnh: camera không xuyên nhân vật hay vật thể, mô hình không xuyên nhau;
   - chạy `tools/qa_video.py` để kiểm tra cháy sáng và khung tối.

## 5. Danh sách chương

1. **Khi AI bước ra thế giới thật:** dây chuyền ô tô; Figure 02 tại BMW; R-01 tách lớp; tiêu đề.
2. **Tại sao phải giống con người?** Cánh tay công nghiệp; bánh xe hay chân; nhà cửa thiết kế cho người; Optimus và Digit; VinMotion tại CES.
3. **Giải phẫu một robot hình người:** khung xương; bộ truyền động; bậc tự do (G1: 23, Atlas: 56); bàn tay; thử cầm trứng; pin; cảm biến; lắp vỏ; bật mắt.
4. **Robot nhìn thế giới như thế nào?** Góc nhìn camera robot; nhận diện vật; bản đồ chiều sâu; LiDAR; camera lòng bàn tay (Figure 03); ra lệnh lấy cốc; VLA; Helix 02 tự làm 4 phút trong bếp; robot bối rối khi đồ đổi chỗ.
5. **Robot học đi như thế nào?** Loạng choạng; vào thế giới mô phỏng với hàng nghìn bản sao; học tăng cường; chuyển giao mô phỏng sang thực tế (Berkeley 2024); học bằng quan sát người.
6. **Cuộc đua robot hình người:** Optimus ở Fremont; Figure 03 tại BMW; Atlas; Digit tại GXO; 1X NEO; Trung Quốc; VinMotion; IFR ~7.000 robot năm 2025.
7. **Vì sao việc đơn giản lại khó?** Nghịch lý Moravec; gấp áo; SpeedFolding 93%; nhà máy so với nhà ở; pin; vùng an toàn; giá G1 ~16.000 USD.
8. **Khi robot bước vào xã hội:** việc làm; dân số già (WHO: 1/6 người từ 60 tuổi vào 2030); chăm sóc người cao tuổi; quyền riêng tư; R-01 bước ra khỏi nhà máy; kêu gọi đăng ký.

## 6. Nguồn số liệu đã kiểm chứng

- BMW Group: Figure 02 hỗ trợ sản xuất hơn 30.000 xe X3, khoảng 10 tháng.
- Agility Robotics / GXO: Digit đã vận chuyển hơn 100.000 thùng hàng (đạt mốc từ 11/2025).
- Tesla, báo cáo quý 3/2026: bắt đầu sản xuất Optimus ở Fremont, giai đoạn đầu.
- Boston Dynamics, CES 2026: Atlas điện có 56 bậc tự do.
- Figure AI, 27/01/2026: Helix 02, chuỗi việc tự chủ khoảng 4 phút trong bếp (61 thao tác).
- IFR World Robotics 2026: khoảng 7.000 robot hình người cỡ lớn bán ra năm 2025.
- Unitree: G1 23 bậc tự do (bản tiêu chuẩn), có camera chiều sâu và LiDAR 3D; giá khởi điểm ~16.000 USD khi ra mắt.
- Radosavovic et al., Science Robotics 2024: học đi trong mô phỏng rồi chuyển sang robot thật.
- Avigal et al., IROS 2022 (SpeedFolding): gấp thành công 93%, trung bình dưới 2 phút.
- WHO: đến năm 2030, 1/6 dân số thế giới từ 60 tuổi trở lên.
- VinMotion (Vingroup): Motion 2 xuất hiện tại CES 2026; MiniMotion giới thiệu năm 2026.
