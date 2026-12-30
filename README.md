# FX-580VN X Simulator

> Dự án cá nhân, phi thương mại (không bán, không quảng cáo, không thu phí), phục vụ học tập và sử dụng riêng. Đây là dự án mô phỏng độc lập, không phải sản phẩm của Casio.

## Lưu ý và tuyên bố miễn trừ

- Dự án không liên kết với, không được Casio bảo trợ và không đại diện cho Casio.
- “Casio”, “ClassWiz” và “fx-580VN X” là tên/nhãn hiệu của chủ sở hữu tương ứng; tên máy chỉ được dùng để mô tả thiết bị tham chiếu.
- Repo không chứa ROM/firmware, logo, font, ảnh chụp máy, file PDF hoặc đoạn văn chép từ hướng dẫn của Casio. Tài liệu thiết kế có dẫn liên kết tới nguồn tham khảo.
- Những lưu ý này không bảo đảm rằng việc sử dụng tên hoặc mô phỏng hành vi sản phẩm không phát sinh vấn đề pháp lý.

## Trạng thái hiện tại

Repo hiện mới có khung React + TypeScript + Vite và trang thông báo dự án đang phát triển. Chưa có giao diện máy tính, bộ phân tích biểu thức, engine toán học hay bất kỳ chế độ tính toán nào được triển khai. Các tính năng trong tài liệu thiết kế là mục tiêu/lộ trình, không phải tính năng hiện có.

Xem [tài liệu thiết kế](./docs/tai_lieu_thiet_ke.md) để biết phạm vi và kế hoạch.

## Công nghệ

- Đang chạy: React, TypeScript strict, Vite.
- Các thư viện đã cài cho những giai đoạn sau: Zustand, Decimal.js và Tailwind CSS. Vitest hiện chỉ chạy bài kiểm tra khởi đầu.
- Chất lượng mã: ESLint và Prettier.

Một số thư viện đã có trong dependency nhưng chưa được dùng trong ứng dụng; cấu hình Tailwind, engine toán học, PWA và CI/CD chưa được triển khai. `private: true` trong `package.json` chỉ ngăn xuất bản nhầm lên npm, không quyết định repo GitHub công khai hay riêng tư.

## Bắt đầu

Yêu cầu: Node.js 24 trở lên và npm.

```bash
npm ci
npm run dev
```

### Kiểm tra

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

Hiện tại bài test chỉ kiểm tra trang khởi đầu; chưa có kiểm thử engine hoặc hành vi máy tính.

## Cấu trúc hiện tại

```text
fx580-simulator/
├── .gitignore
├── .prettierrc
├── docs/
│   └── tai_lieu_thiet_ke.md
├── eslint.config.js
├── index.html
├── LICENSE
├── package-lock.json
├── package.json
├── public/
│   └── favicon.svg
├── README.md
├── src/
│   ├── App.css
│   ├── App.test.tsx
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

## Lộ trình

- [x] Khởi tạo khung React + TypeScript + Vite và các lệnh kiểm tra cơ bản.
- [ ] Giai đoạn 0: kiểm chứng các hành vi ảnh hưởng kiến trúc, thử nghiệm trình soạn biểu thức và LCD.
- [ ] Giai đoạn 1: khung UI, nhập liệu và kiểm thử tự động.
- [ ] Giai đoạn 2: Calculate (MVP).
- [ ] Các giai đoạn sau: những mode nâng cao, PWA và hoàn thiện trải nghiệm.

Chi tiết và tiêu chí hoàn thành nằm trong [tài liệu thiết kế](./docs/tai_lieu_thiet_ke.md).

## Giấy phép

Mã nguồn trong repo được cấp phép theo MIT; xem [LICENSE](./LICENSE). Dự án do tác giả duy trì với mục đích cá nhân, phi thương mại, nhưng MIT cho phép người nhận mã nguồn sử dụng, sửa đổi và phân phối, kể cả cho mục đích thương mại. MIT không cấp quyền đối với tên hoặc nhãn hiệu của bên thứ ba.
