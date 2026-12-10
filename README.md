# Smart Student Card — Student Mobile (React Native / Expo)

Ứng dụng di động dành cho sinh viên được chuyển đổi từ Flutter sang **React Native (Expo + TypeScript)**, kết nối trực tiếp tới `smart-card-BE`: xác thực JWT, xem thẻ sinh viên, quét thẻ, đổi mã PIN, giải mã hồ sơ sinh viên bằng PIN, xem số dư ví, lịch sử giao dịch và thanh toán căn tin (ký ECDSA P-256 qua Simulator).

## Cấu trúc thư mục

```text
user-app/
├── assets/                  # Icons, splash
├── src/
│   ├── api/                 # HTTP client, BackendApiClient, SimulatorApiClient
│   ├── components/          # UI components dùng chung
│   ├── config/              # Đọc biến môi trường (.env)
│   ├── constants/           # Bảng màu & hằng số giao diện
│   ├── contexts/            # AuthContext quản lý phiên đăng nhập & dữ liệu dashboard
│   ├── hooks/               # Custom hooks (useStudentDashboard)
│   ├── navigation/          # Stack & Bottom Tab navigation
│   ├── screens/             # Các màn hình theo module (auth, home, card, wallet, profile)
│   ├── services/            # Singleton services (backendService, simulatorService)
│   ├── types/               # TypeScript interfaces cho models & API
│   └── utils/               # Format tiền/ngày, AID validation, StudentProfileTlv
├── .env                     # Biến môi trường cục bộ
├── .env.example             # Mẫu biến môi trường
├── app.json                 # Cấu hình Expo
├── App.tsx                  # Entry component
├── index.ts                 # Expo root registration
├── package.json
└── tsconfig.json
```

## Biến môi trường (`.env`)

- `EXPO_PUBLIC_BACKEND_URL`: URL của `smart-card-BE` (mặc định `http://10.0.2.2:3000` trên Android Emulator, `http://localhost:3000` trên iOS/Web).
- `EXPO_PUBLIC_SIMULATOR_URL`: URL của Java Card Simulator (mặc định `http://10.0.2.2:8080` trên Android Emulator, `http://localhost:8080` trên iOS/Web).
- `EXPO_PUBLIC_SIMULATOR_TOKEN`: Token gọi Simulator.

## Chạy ứng dụng

```bash
npm install
npm run typecheck
npm start
```
