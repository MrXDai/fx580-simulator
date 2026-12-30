# TÀI LIỆU THIẾT KẾ & KHUNG PHÁT TRIỂN: FX-580VN X SIMULATOR (CROSS-PLATFORM)

> **Phạm vi:** dự án cá nhân, phi thương mại (không bán, không quảng cáo, không thu phí), phục vụ học tập và sử dụng riêng. Mã nguồn công khai từ đầu tại repo GitHub `fx580-simulator`.
>
> **Lưu ý (Disclaimer):** dự án không liên kết với và không được Casio bảo trợ. "Casio", "ClassWiz", "fx-580VN X" thuộc về chủ sở hữu tương ứng, ở đây chỉ để chỉ máy tham chiếu. Phi thương mại và có ghi chú này không loại trừ hoàn toàn khả năng bị yêu cầu đổi tên hoặc gỡ repo.
>
> **Quy tắc cho repo công khai:**
> - `README.md` ghi phạm vi và disclaimer ở trên ngay đầu trang.
> - Không đưa lên repo: logo, ROM/firmware, font của Casio, ảnh chụp máy, file PDF hoặc đoạn văn chép từ hướng dẫn của Casio (chỉ dẫn link).
> - Không commit khóa bí mật, token hay dữ liệu cá nhân.
> - Giấy phép mã nguồn: `MIT` (đề xuất), không áp dụng cho tên và thương hiệu của bên khác.

---

## 1. Tổng Quan Dự Án
- **Mục tiêu:** Tái hiện bố cục phím, luồng tương tác bàn phím (SHIFT/ALPHA/OPTN/MENU), hiển thị tự nhiên (Natural Textbook Display) và toàn bộ 12 chế độ tính toán của máy tính **fx-580VN X**.
- **Nền tảng mục tiêu:** Chạy mượt trên cả **Desktop (Windows, macOS, Linux)** và **Mobile (iOS, Android)** từ một codebase duy nhất.
- **Định hướng công nghệ (Đề xuất):**
  - **Core Framework:** React + TypeScript + Vite + **PWA**, là bản phát hành duy nhất của phiên bản 1 (cài trực tiếp trên điện thoại và máy tính, chạy offline, không qua store). Capacitor / Tauri để sau, chỉ làm khi cần `.apk` / `.ipa` / `.exe`.
  - **Trình duyệt tối thiểu:** Chrome/Edge 111, Safari 16.4 (gồm iOS), Firefox 128; màn hình từ `320 × 568` px CSS.
  - **State Management:** Zustand (nhẹ, tách biệt rõ trạng thái màn hình, bộ nhớ biến, lịch sử, mode).
  - **Math Engine (một lõi duy nhất, tự viết phần số chính xác):**
    - **Số chính xác:** kiểu dữ liệu riêng cho phân số, căn thức và bội của π, xây trên `BigInt`, để kiểm soát đúng dạng kết quả như máy thật.
    - **Số gần đúng:** `Decimal.js` với độ chính xác làm việc 30 chữ số có nghĩa (gồm chữ số bảo vệ). Không làm tròn ở từng bước bên trong. Làm tròn số thập phân về 15 chữ số có nghĩa khi kết thúc biểu thức hoặc ghi vào `Ans`/biến nhớ, nên phép tính sau chỉ nhận 15 chữ số có nghĩa. Phân số, căn, π giữ nguyên dạng chính xác. Hiển thị 10 chữ số theo 4.2.
    - **Đạo hàm, tích phân, `SOLVE`:** tính bằng phương pháp số theo 4.6, không cần CAS.
    - Không ghép nhiều thư viện CAS (Nerdamer, Algebrite, SymEngine): mỗi thư viện rút gọn một kiểu. Chỉ cân nhắc thêm một thư viện nếu phát sinh nhu cầu cụ thể.
    - **Custom AST Renderer** vẽ Natural Textbook Display lên `<canvas>` (3.7), dựng từ cây soạn thảo và dùng chung con trỏ với trình soạn biểu thức (xem 2.5).
  - **UI & Styling:** Tailwind CSS + CSS Grid cho thân máy và bàn phím (thông số ở 3.7), SVG cho phím điều hướng; màn hình LCD vẽ bằng Canvas 2D.

### 1.1. Quy Ước Về Mức Độ Xác Minh
- **TBD:** hành vi chưa xác minh được; không được coi là đúng với máy thật cho đến khi kiểm chứng (danh sách ở Mục 10).
- **Lựa chọn của dự án:** quyết định thiết kế (công nghệ, cấu trúc mã, thuật toán phụ trợ), không phải hành vi của máy.
- Khi tài liệu này khác với máy thật hoặc hướng dẫn chính thức của Casio, máy thật và hướng dẫn được ưu tiên.

---

## 2. Kiến Trúc Hệ Thống (Layered Architecture)

```text
┌─────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                   │
│  LCD Display (Status Bar + Main View + Cursor + Scroll) │
│  Physical Keypad Grid (50 Keys + Shift/Alpha Labels)    │
├─────────────────────────────────────────────────────────┤
│                    INTERACTION LAYER                    │
│  Key Dispatcher (Xử lý tổ hợp SHIFT, ALPHA, STO, RCL)   │
│  Keyboard Shortcut Mapper (Bàn phím vật lý máy tính)    │
│  Haptic Feedback & Click Sound Engine (Web Audio API)   │
├─────────────────────────────────────────────────────────┤
│                   APPLICATION LAYER                     │
│  Mode Manager (12 Modes: Calculate, Complex, Matrix...) │
│  Expression Editor (cây soạn thảo, con trỏ)             │
│  Memory Manager (A-F, x, y, z, M, Ans, PreAns)          │
│  Settings Manager · Undo (1 bước, thuộc trình soạn)     │
├─────────────────────────────────────────────────────────┤
│                    COMPUTATION ENGINE                   │
│  Parser (cây soạn thảo -> AST ngữ nghĩa)                │
│  Exact Arithmetic Solver (Phân số, Căn, Pi, Số phức)    │
│  Numerical (Gauss-Kronrod, Central Diff, Newton)        │
│  Matrix / Vector / Base-N / Distribution / Equation     │
│  Result Formatter (kết quả -> cấu trúc hiển thị)        │
├─────────────────────────────────────────────────────────┤
│                   PERSISTENCE LAYER                     │
│  Lưu / đọc / kiểm tra / migrate dữ liệu (localStorage)  │
└─────────────────────────────────────────────────────────┘
```

### 2.1. Nguyên Tắc Phụ Thuộc
- Presentation không gọi thẳng thuật toán số và không tự xử lý quy tắc nghiệp vụ; mọi thao tác đi qua Application.
- `engine/` không phụ thuộc UI, store hay trình duyệt, để kiểm thử độc lập.
- Các mode dùng lõi số qua API đã định nghĩa. Persistence do Application điều phối.
- Engine chạy trong **Web Worker** (lựa chọn của dự án). Vòng lặp đồng bộ không nhận được `postMessage` hủy, nên khi bấm `AC` thì gọi `worker.terminate()` rồi khởi tạo worker mới; mỗi yêu cầu có `requestId` để bỏ qua phản hồi cũ. Worker không giữ trạng thái: nhận bản chụp biến và cài đặt (dạng `SerializedCalcValue`, xem 2.4), trả về kết quả cùng các thay đổi bộ nhớ (cũng đã tuần tự hóa), chỉ áp dụng khi thành công. Cách này không cần `SharedArrayBuffer` hay header COOP/COEP.

### 2.2. Luồng Xử Lý Một Phép Tính
`Nhận biểu thức → Kiểm tra đầu vào → Phân tích cú pháp → Tính → Kiểm tra miền kết quả → Định dạng → Cập nhật màn hình và bộ nhớ`

Mỗi **câu lệnh đơn** được xử lý như một giao dịch: nếu lỗi hoặc bị ngắt bằng `AC` thì câu lệnh đó không cập nhật `Ans`, `PreAns` hay biến nhớ, không ghi dở dữ liệu, và biểu thức được giữ lại. `AC` **khi đang tính** chỉ ngắt phép tính; `AC` **ở màn hình lỗi** xóa luôn biểu thức (xem 4.4). Với đa câu lệnh `:`, mỗi lần bấm `=` chạy một câu; kết quả và tác động của các câu đã chạy vẫn còn khi câu sau bị lỗi (ví dụ `Pol(1,1) : 1÷0` vẫn đã ghi `x`, `y`).

### 2.3. Trạng Thái & Phím Bổ Trợ
Các nhóm trạng thái tách riêng: biểu thức đang nhập, phím bổ trợ, mode, màn hình (kết quả, vị trí cuộn), bộ nhớ, cài đặt, điều hướng (menu, con trỏ), lỗi, lịch sử.

```text
Ready / Editing ── SHIFT ──> ShiftPending
                ── ALPHA ──> AlphaPending
                ── STO ────> StoPending (chờ phím biến)
                ── RECALL ─> RecallView (bảng giá trị biến)
                ── CALC ───> CalcPrompt (nhập giá trị biến) ──> Evaluating
                ── SOLVE ──> SolvePrompt (nhập biến, chọn biến cần giải) ──> Evaluating
                ── = ──────> Evaluating
                ── MENU / SETUP / OPTN ──> Overlay
Evaluating ──> Result | Error
Evaluating (SOLVE) ──> SolveContinue ── = ──> Evaluating
Evaluating ── AC ──> Editing
Result ── STO ──> StoPending            (kể cả nghiệm của Equation/Func)
Result (kết quả không tràn ngang) ── ◀ / ▶ ──> Editing
Result (kết quả tràn ngang) ── ◀ / ▶ ──> cuộn dòng kết quả
Result (cả hai dòng tràn) ── AC ──> Editing (◀ / ▶ cuộn dòng nhập)
Result (trường hợp khác) ── AC ──> Ready
Ready / Result ── ▲ / ▼ ──> HistoryView ── ◀ / ▶ ──> Editing ;  HistoryView ── AC ──> Ready
Matrix/Vector/Stat/Dist/Table/Equation/Inequality/Ratio ──> Editor (lưới, hệ số, danh sách) ⇄ Result
SHIFT AC / tự tắt ──> Off ── ON ──> Ready
```

- Sau `STO`, bấm thẳng phím mang nhãn biến (`A–F`, `x`, `y`, `z`, `M`), không cần bấm `ALPHA`.
- Nhấn `SHIFT`/`ALPHA` lần nữa thì tắt chỉ báo `S`/`A`.
- **TBD:** modifier có mất khi mở menu hoặc đổi mode không; nhấn `SHIFT` rồi `ALPHA` liên tiếp; phím bấm trong lúc đang tính (trừ `AC`).

### 2.4. Kiểu Dữ Liệu Số & Kết Quả

```ts
type NumericValue =
  | IntegerValue      // -5, 0, 12
  | FractionValue     // 2/3 (mẫu khác 0, tối giản, dấu đặt ở tử)
  | DecimalValue      // giá trị gần đúng (Decimal.js)
  | RadicalValue      // tổng các hạng tử coef·√n (√12 -> 2√3)
  | PiMultipleValue   // hệ số·π (2π + π/2 -> 5π/2)
  | ComplexValue;     // phần thực và phần ảo lưu riêng

interface IntegerValue    { kind: "int"; value: bigint }
interface FractionValue   { kind: "frac"; num: bigint; den: bigint }  // den > 0n, tối giản
interface DecimalValue    { kind: "dec"; value: Decimal }
interface PiMultipleValue { kind: "pi"; coef: FractionValue }         // coef = 0 -> IntegerValue 0

type RealValue = Exclude<NumericValue, ComplexValue>;
interface ComplexValue { kind: "complex"; re: RealValue; im: RealValue } // không lồng số phức
interface RadicalValue {
  kind: "radical";
  // radicand > 0n, không có thừa số chính phương; gộp hạng tử trùng;
  // chỉ còn radicand = 1n thì hạ về FractionValue / IntegerValue
  terms: { coef: FractionValue; radicand: bigint }[];  // radicand = 1 là phần hữu tỉ
}

interface NumericPolicy {
  internalDigits: 30;           // lựa chọn của dự án
  storeDigits: 15;              // chỉ làm tròn DecimalValue; kiểu chính xác giữ nguyên dạng
  preferExactResult: boolean;   // theo Input/Output và phím = hay SHIFT =
  angleUnit: "DEG" | "RAD" | "GRA";
}

interface FormattedResult {
  layout: "math" | "linear";                 // cách bố trí
  notation: "exact" | "decimal";             // cách viết số
  kind: "number" | "complex" | "matrix" | "vector" | "table" |
        "boolean" |                          // Verify: True / False
        "message" |                          // No Solution, All Real Numbers…
        "intervals" |                        // Inequality
        "pairs" | "factorization";           // ÷R, Pol, Rec, nghiệm, Statistics ; FACT
  nodes: DisplayNode[];
  plainText: string;            // dùng cho test và trợ năng
  isScrollable: boolean;
}

// Cấu trúc hiển thị, không chứa giá trị số (số đã định dạng thành chuỗi)
type DisplayNode =
  | { kind: "text"; text: string }                        // chữ số, chữ, thông báo
  | { kind: "symbol"; symbol: string }                    // ×, π, ∠, i, ≤, …
  | { kind: "fraction"; whole?: DisplayNode[]; num: DisplayNode[]; den: DisplayNode[] }
  | { kind: "root"; index?: DisplayNode[]; radicand: DisplayNode[] }
  | { kind: "script"; base: DisplayNode[]; sup?: DisplayNode[]; sub?: DisplayNode[] }
  | { kind: "recurring"; digits: string }                 // phần tuần hoàn
  | { kind: "matrix"; cells: DisplayNode[][][] }          // ma trận; vector là một hàng hoặc một cột
  | { kind: "table"; header?: DisplayNode[][]; rows: DisplayNode[][][] }  // ô lỗi là text "ERROR"
  | { kind: "line"; align: "left" | "right"; children: DisplayNode[] };
```

- **Giới hạn dạng chính xác** (lựa chọn của dự án): tử và mẫu dưới `10³⁰`; chỉ rút thừa số chính phương khi số dưới căn không quá `10¹²`; tối đa 4 hạng tử căn. Vượt giới hạn → `DecimalValue`. Ngưỡng hiển thị ở 4.2 áp dụng riêng, chỉ cho kết quả cuối.
- **Kiểm trước khi tính:** với lũy thừa, ước lượng `y·log10|x|` trước: `≥ 100` → `Math ERROR`; `< −99` → tràn dưới. Chỉ lũy thừa bằng `BigInt` khi số chữ số ước lượng của tử và mẫu không quá 30. Với `Σ`, `Π` và chuỗi phép tính, kiểm giới hạn sau **mỗi** bước.
- **Căn lồng căn** (ví dụ `√(3+2√2)`): phiên bản 1 trả số thập phân (**TBD** so với máy thật).
- **Chuẩn hóa căn và π:** khử căn ở mẫu khi mẫu có 1–2 hạng tử, còn lại chuyển thập phân; chỉ giữ dạng `π` cho bội hữu tỉ thuần (`π ÷ π` là số hữu tỉ, `π × π` chuyển thập phân).
- Không chuyển sang số thập phân quá sớm; tầng tính toán không tự tạo chuỗi hiển thị.
- Dạng trộn: hữu tỉ + `√` được giữ chính xác, ví dụ `(1+√5)/2`, khi nằm trong ngưỡng dạng `√` (TBD). Hữu tỉ + `π` chuyển sang thập phân, vì máy chỉ hỗ trợ dạng bội thuần của `π` (`nπ`, `d/c π`, `a b/c π`).
- Hằng số nội bộ phải dùng đúng giá trị của máy: `π = 3.14159265358980`, `e = 2.71828182845904` (không dùng π, e độ chính xác cao hơn của thư viện khi tính thập phân).

**Giá trị lượng giác chính xác** (lựa chọn của dự án; phạm vi và ngưỡng **TBD**, đối chiếu máy thật):
- Với góc là bội của 15° (`π/12` rad, `50/3` grad), `sin`, `cos`, `tan` trả giá trị từ bảng chính xác; `sin⁻¹`, `cos⁻¹`, `tan⁻¹` tra ngược cùng bảng (`sin⁻¹(0.5)` = `π/6` ở Rad).
- Đường tính thập phân: trước khi gọi `sin`/`cos`/`tan`, kiểm xem góc có phải là một bội của 15° (tính bằng `π` nội bộ ở trên) không; nếu phải thì dùng đúng bội đó. Cách so phụ thuộc đơn vị góc (lựa chọn của dự án, **TBD**):
  - `DEG`, `GRA`: làm tròn góc và bội gần nhất về 15 chữ số có nghĩa rồi so **bằng nhau**, không cộng thêm dung sai. `1÷3×270` vẫn là `90`, còn `8999999910.00001°` không bị coi là `8999999910°`.
  - `RAD`: so trên giá trị 30 chữ số, coi là trùng khi độ lệch tương đối không quá `10⁻²⁵`. Góc tạo từ `π` (`sin(π)`, `tan(π÷2)`, `sin(√2×1000π÷√2)`) vẫn được nhận ra, còn góc thập phân lớn nhập tay không bị kéo về bội `π`. Góc lớn đã làm tròn 15 chữ số khi lưu vào biến có thể không còn được nhận ra.

**Nhận dạng bội π cho kết quả số** (lựa chọn của dự án, **TBD**): ở `MathI/MathO`, kết quả của `∫` được đổi về dạng `π` nếu `|x| < 10⁶`, dạng đó thỏa giới hạn phân số ở 4.2 và lệch giá trị số không quá `1×10⁻¹²` (tương đối). Ngoài ra giữ thập phân.

**Tuần tự hóa** (dùng chung cho `postMessage` và `localStorage`): `JSON.stringify` báo lỗi với `bigint`, còn structured clone làm đối tượng `Decimal` mất prototype. Mọi giá trị số phải đi qua `serialize` / `deserialize`, trong đó `bigint` và `Decimal` được ghi thành chuỗi.

```ts
type SerializedReal =
  | { kind: "int"; value: string }
  | { kind: "frac"; num: string; den: string }
  | { kind: "dec"; value: string }
  | { kind: "pi"; num: string; den: string }
  | { kind: "radical"; terms: { num: string; den: string; radicand: string }[] };
type SerializedValue =
  | SerializedReal
  | { kind: "complex"; re: SerializedReal; im: SerializedReal };
type SerializedCalcValue =   // mọi CalcValue: biến nhớ, postMessage, localStorage
  | SerializedValue
  | { kind: "matrix"; rows: number; cols: number; data: SerializedValue[][] }
  | { kind: "vector"; data: SerializedValue[] }
  | { kind: "basen"; value: number; base: 2 | 8 | 10 | 16 };
```

**Kiểu cho mode và evaluator:**

```ts
interface MatrixValue { kind: "matrix"; rows: number; cols: number; data: NumericValue[][] } // tối đa 4×4
interface VectorValue { kind: "vector"; data: NumericValue[] }                               // 2 hoặc 3 phần tử
interface BaseNValue  { kind: "basen"; value: number; base: 2 | 8 | 10 | 16 }               // số nguyên 32 bit có dấu

type CalcValue = NumericValue | MatrixValue | VectorValue | BaseNValue;

// V = CalcValue bên trong engine; V = SerializedCalcValue khi qua Worker
type Cell<V> = V | { error: true };                  // ô ERROR

interface Interval<V> {                              // null = vô cực
  from: V | null; to: V | null;
  fromClosed: boolean; toClosed: boolean;
}

type ResultValue<V> =
  | V
  | boolean                                          // Verify
  | { message: string }                              // No Solution, All Real Numbers…
  | { pairs: [string, V][] }                         // ÷R, Pol, Rec, Statistics, nghiệm hệ
  | { table: { columns: string[]; rows: Cell<V>[][] } }  // Table, Distribution dạng danh sách (≤ 45)
  | { solutions: [string, V][];                      // Equation/Func đa thức
      extrema: { type: "min" | "max"; x: V; y: V }[] }
  | { intervals: Interval<V>[] };                    // Inequality: x = 1 là [1, 1]; x ≠ 1 là hai khoảng mở

type EvaluationResult<V = CalcValue> =
  | { ok: true; value: ResultValue<V>;
      display?: "sexagesimal" | "factorization";   // cách hiển thị, giá trị vẫn là số
      memoryWrites: Partial<Record<string, V>> }
  | { ok: false; error: CalculatorError | SimulatorError };

interface WorkerResponse {
  requestId: number;
  result: EvaluationResult<SerializedCalcValue>;     // không gửi bigint / Decimal
}

interface SimulatorError { code: "TOO_COMPLEX" | "TIMEOUT_GUARD" | "STORAGE" | "INTERNAL"; detail?: string }
```

Độ-phút-giây lưu dưới dạng số thập phân (độ), kèm cờ `display: "sexagesimal"`. `MatrixValue` và `VectorValue` được tuần tự hóa theo từng phần tử bằng `SerializedValue` (xem `SerializedCalcValue`).

### 2.5. Trình Soạn Biểu Thức, AST & Parser

**Hai cây tách biệt:**
- **Cây soạn thảo (`EditorNode`):** thứ người dùng đang gõ, gồm dãy ký hiệu và các mẫu (phân số, căn, mũ…). Được phép dở dang hoặc sai cú pháp (`2++`, ô trống, thiếu ngoặc). `CursorPosition`, `DEL`, `UNDO` và phần hiển thị làm việc trên cây này.
- **AST ngữ nghĩa:** do Parser dựng từ cây soạn thảo khi tính. Chỉ tồn tại khi cú pháp hợp lệ; Evaluator chỉ đọc cây này.
- Mỗi node AST giữ `sourceId` trỏ về node soạn thảo tạo ra nó. Lỗi cú pháp trỏ thẳng vào node soạn thảo; lỗi khi tính được ánh xạ qua `sourceId` thành `CalculatorError.nodeId`.

**Loại node** (cây soạn thảo và AST dùng loại tương ứng): số (nguyên, thập phân, thập phân tuần hoàn, độ-phút-giây), biến, hằng số, toán tử một ngôi / hai ngôi / hậu tố, phân số, hỗn số, lũy thừa, căn, logarit, giá trị tuyệt đối, hàm, tích phân, đạo hàm, `Σ`, `Π`, ngoặc, so sánh (Verify), đa câu lệnh (`:`), tham chiếu ma trận / vector, ô trống trong mẫu. Mỗi node có `id` ổn định.

```ts
type NodeId = string;

// Tiền tố bắt buộc, để các ký hiệu viết giống nhau không lẫn vào nhau
type TokenNamespace =
  | "var"    // var:F (biến nhớ), var:e (biến E)
  | "const"  // const:F (Faraday), const:e (điện tích nguyên tố), const:g, const:h
  | "math"   // math:pi, math:e (số Euler), math:i
  | "unit"   // unit:grad (góc)
  | "base"   // base:h, base:d, base:b, base:o
  | "eng"    // eng:k, eng:M, eng:G
  | "conv" | "op" | "fn" | "paren" | "stat" | "mat" | "vct";
type TokenId = `${TokenNamespace}:${string}`;

interface Slot { id: NodeId; items: EditorNode[] }   // gốc biểu thức cũng là một Slot

type TemplateKind =
  | "fraction" | "mixed" | "sqrt" | "nthroot" | "power" | "logbase" | "abs"
  | "integral" | "derivative" | "sum" | "product" | "recurring";

type EditorNode =
  | { kind: "char"; id: NodeId; ch: string }                   // một chữ số hoặc dấu thập phân
  | { kind: "token"; id: NodeId; token: TokenId; auto?: true } // toán tử, biến, hằng, ngoặc, hàm, ...
  | { kind: "template"; id: NodeId; template: TemplateKind; slots: Slot[] }; // thứ tự ô cố định theo từng mẫu

interface CursorPosition {
  slotId: NodeId;
  index: number;   // 0..items.length, con trỏ đứng trước items[index]
}
```

Mỗi ký tự số là một node, nên vị trí con trỏ chỉ có một nghĩa: chỉ số trong một `Slot`. Vai trò của ô (tử, mẫu, cận, `tol`...) suy ra từ mẫu chứa nó. Chi phí byte lấy qua hàm `byteCost(node)`.

**Điều hướng:** `◀`/`▶` đi tuần tự qua các vùng; `▲`/`▼` đi giữa các vùng xếp dọc (tử/mẫu, cận trên/dưới); con trỏ không được trỏ tới node đã xóa. Trong mẫu hỗn số, `∫`, `Σ`, `Π` có phím tắt nhảy ra ngay sau hoặc ngay trước mẫu. Quy tắc chi tiết từng cấu trúc: **TBD**.

**Sửa biểu thức:**
- `DEL` xóa tại con trỏ; `AC` xóa toàn bộ phép tính đang nhập. Hai thao tác tách biệt.
- `UNDO` (`ALPHA DEL`) hoàn tác **một** thao tác phím cuối; bấm lần nữa để làm lại. Không làm Undo nhiều bước.
- `INS` (`SHIFT DEL`): ở `LineI` chuyển chèn/ghi đè; ở `MathI` đưa giá trị hoặc cụm trong ngoặc phía sau con trỏ vào hàm (ví dụ vào `√`).
- Khi dòng nhập chỉ còn từ 10 byte trống trở xuống, con trỏ đổi sang một hình dạng riêng, khác cả con trỏ chèn và ghi đè. Để cài đặt được cần khai báo `MAX_INPUT_BYTES` (tạm dùng 199, **TBD**) và số byte của từng loại node (**TBD**). Quy tắc `byteCost` tạm để viết được trình soạn thảo (lựa chọn của dự án, **TBD**, thay bằng số đo trên máy thật): `char` và `token` = 1 byte; `template` = 1 byte cộng tổng byte nội dung các ô (ô trống = 0).

**Thứ tự ưu tiên** (toán tử hai ngôi cùng mức tính từ trái sang phải):

| Mức | Thành phần |
| :---: | :--- |
| 1 | Biểu thức trong ngoặc |
| 2 | Hàm có ngoặc: `sin(`, `log(`, … |
| 3 | Hàm hậu tố (`x²`, `x³`, `x⁻¹`, `x!`, `°'"`, `°`, `r`, `g`, `%`, `▶t`), ký hiệu kỹ thuật, lũy thừa, căn |
| 4 | Phân số |
| 5 | Dấu âm `(-)`, ký hiệu cơ số (`d`, `h`, `b`, `o`) |
| 6 | Lệnh đổi đơn vị, giá trị ước lượng `x̂`, `ŷ`, `x̂1`, `x̂2` |
| 7 | Phép nhân bỏ dấu |
| 8 | `nPr`, `nCr`, ký hiệu dạng cực `∠` |
| 9 | Tích vô hướng `•` |
| 10 | `×`, `÷`, `÷R` |
| 11 | `+`, `−` |
| 12 | `and` |
| 13 | `or`, `xor`, `xnor` |
| — | So sánh của Verify (`=`, `≠`, `<`, `≤`, `>`, `≥`): parser xử lý sau mọi phép tính (bảng của Casio không liệt kê). `:` chỉ là dấu tách câu lệnh, không phải toán tử |

**Thuật toán parser (lựa chọn của dự án): Shunting-Yard** với hai chồng tường minh, vì mô phỏng trực tiếp được chồng số và chồng lệnh của máy.
- Mỗi toán hạng chờ tính chiếm 1 mức chồng số (tối đa 10, Complex còn 5); mỗi toán tử, dấu ngoặc mở hoặc hàm đang chờ chiếm 1 mức chồng lệnh (tối đa 24).
- Ô con của mẫu được phân tích đệ quy nhưng dùng chung bộ đếm chồng.
- Chồng ma trận (3) và vector (5) được đếm riêng khi tính.
- Vượt giới hạn → `Stack ERROR`. Cách đếm chính xác của máy: **TBD**.

**Quy tắc cho parser** (bảng trên không đủ để viết parser một cách máy móc):
- Dấu `(-)` tiền tố được phép đứng ở mọi vị trí chờ toán hạng, kể cả ngay sau `^`, `×`, `÷`: `2^-3` = `2^(-3)`, `e^-2` = `e^(-2)`. Vẫn giữ `-2² = -(2²)`.
- Ở `MathI`, số mũ, căn, phân số là mẫu (template): nội dung trong ô là một cây con, ranh giới ô quyết định phạm vi. Bảng ưu tiên chỉ áp dụng cho các thành phần viết tuyến tính trong cùng một ô hoặc trên dòng `LineI`.
- Tách riêng ba nhóm trong parser: tiền tố, hậu tố, toán tử hai ngôi.
- Lũy thừa: phạm vi do ô mẫu (`MathI`) hoặc ngoặc mở sau `^(` (`LineI`) quyết định, không suy từ tính kết hợp: `2^(3^2) = 512`, `(2^3)^2 = 64`.
- Tiền tố chồng nhau (`(-)`, `d`, `h`, `b`, `o`) áp dụng từ phải sang trái. `Not(` và `Neg(` là hàm có ngoặc (mức 2).

**Bỏ ngoặc đóng:** khi bấm `=` (hoặc gặp `:`), parser tự đóng các ngoặc và hàm còn mở ở cuối biểu thức hoặc cuối ô: `(2+3)×(4−1` = `15`. Ngoặc đóng thừa → `Syntax ERROR`. Ngoặc đứng trước dấu phẩy phân tách đối số (ví dụ trong `f(x)` của `∫` ở `LineI`) phải đóng đủ.

Khi phép nhân bỏ dấu đứng sau phép chia, máy **tự chèn ngoặc vào biểu thức hiển thị**: `6 ÷ 2(1 + 2)` → `6 ÷ (2(1 + 2))`; `4π ÷ 2π` → `4π ÷ (2π)`.

Cách xử lý (lựa chọn của dự án, **TBD** các ca chuỗi dài):
- Áp dụng cho cả chuỗi nhân bỏ dấu nằm ngay sau `÷` trong cùng một ô: `6 ÷ 2(3)(4)` → `6 ÷ (2(3)(4))`. Đường gạch của mẫu phân số không tính là `÷`.
- Parser chỉ trả về danh sách vị trí cần chèn. Application chèn vào cây soạn thảo khi bấm `=`; `engine/` không tự sửa cây.
- Ngoặc tự chèn mang cờ `auto` để phân biệt khi test. Sau đó nó là ngoặc bình thường: `◀` vào sửa vẫn còn, `DEL` xóa được, `UNDO` không hoàn tác bước tự chèn (lựa chọn của dự án, **TBD**).

---

## 3. Thiết Kế Giao Diện (UI/UX) Theo Thông Số Của Dự Án

### 3.1. Bảng Màu (Color Palette)
| Thành phần | Mã màu đề xuất | Mô tả |
| :--- | :--- | :--- |
| Vỏ thân máy (Carbon Pattern) | `#1B1C1E` | Đen nhám có họa tiết vân carbon nhẹ (tự vẽ bằng CSS) |
| Viền khung ngoài | `#E5E7EB` | Trắng bạc bo góc lớn |
| Nền màn hình LCD | `#9EA78E` | Xanh xám LCD đặc trưng, độ tương phản cao |
| Mực hiển thị LCD | `#111612` | Đen ánh xanh đậm |
| Nhãn `SHIFT` | `#C8A84E` | Vàng đồng |
| Nhãn `ALPHA` | `#D9434E` | Đỏ (đối chiếu sắc độ với máy thật) |
| Nhãn chức năng số phức | `#9B6BC4` | Tím, dùng trong mode Complex (đối chiếu sắc độ với máy thật) |
| Nhãn Hệ cơ số (`DEC`, `HEX`, `BIN`, `OCT`) | `#3B82F6` | Xanh dương nhạt |
| Phím chức năng (Khu vực 2, 4 hàng) | `#141517` | Đen bóng chữ trắng |
| Phím `DEL` & `AC` | `#2464C4` | Xanh dương đậm |
| Phím số & Phép toán cơ bản | `#F3F4F6` | Trắng ngà chữ đen đậm |
| Phím điều hướng & 4 phím trên cùng | `#9CA3AF` | Ánh kim loại (Metallic Silver) |

### 3.2. Cấu Trúc Màn Hình LCD
- **Độ phân giải logic tham chiếu:** `192 x 63` điểm ảnh (tỉ lệ ~3:1).
- **Thanh trạng thái (Status Bar - Hàng trên cùng):**
  - Hiển thị biểu tượng nhỏ: `[S]` (Shift), `[A]` (Alpha), `[M]` (Memory M), `[STO]` (Store), `[D]`/`[R]`/`[G]` (Degree/Radian/Gradian), `[FIX]`/`[SCI]`, `[MATH]` (`MathI/MathO` và `MathI/DecimalO`), `[i]`/`[∠]` (cài đặt Complex là `a+bi` / `r∠θ`), `[Disp]` (kết quả trung gian của đa câu lệnh), `[▲/▼]` (Còn nội dung cuộn dọc), `[◀/▶]` (dòng nhập hoặc dòng kết quả còn tràn ngang, hiện ở cạnh dòng), `[E]` (Engineer Symbol), `[Dec]/[Hex]/[Bin]/[Oct]` (Base-N).
- **Vùng hiển thị chính (Main Canvas):**
  - Hỗ trợ 4 tùy chọn `Input/Output`:

    | Tùy chọn | Cách nhập | Cách xuất |
    | :--- | :--- | :--- |
    | `MathI/MathO` (mặc định) | Tự nhiên (phân số, căn, mũ, tích phân xếp tầng) | Dạng chính xác nếu được |
    | `MathI/DecimalO` | Tự nhiên | Luôn thập phân |
    | `LineI/LineO` | Một dòng | Thập phân hoặc phân số |
    | `LineI/DecimalO` | Một dòng | Luôn thập phân |
  - Con trỏ nhấp nháy: nét dọc ở chế độ chèn; nét ngang ở chế độ ghi đè (chỉ có ở `LineI/LineO`, `LineI/DecimalO`); hình dạng thứ ba khi dòng nhập gần đầy (xem 2.5; hình cụ thể **TBD**).
  - Nhập số thập phân tuần hoàn chỉ khả dụng ở `MathI/MathO`, `MathI/DecimalO`.
  - Kết quả là một số căn lề **phải**, biểu thức căn lề **trái**. `True`/`False`, thông báo chữ, bảng và ma trận có bố cục riêng.
  - Trạng thái đang tính (màn hình bận hoặc trống), icon phân biệt `MathI/MathO` với `MathI/DecimalO`, chỉ báo khi `RECALL`: **TBD**.

- **Cây hiển thị (Display Tree):** AST ngữ nghĩa chỉ dùng để tính; `AstRenderer` dựng từ cây soạn thảo một cây bố cục (kích thước, vị trí, căn hàng, vùng con trỏ, vùng cuộn). Con trỏ luôn tham chiếu node của cây soạn thảo nên chỉ có một nguồn dữ liệu.

### 3.3. Ma Trận Bàn Phím (Exact Keypad Layout)

#### Khu vực 1: Điều khiển hệ thống & Điều hướng (Phía trên)
- **Trái:** `SHIFT` | `ALPHA`
- **Giữa:** D-Pad 4 hướng (`▲`, `▼`, `◀`, `▶`), chiếm cột 3–4 của cả hàng hệ thống và hàng 1 khu vực 2 (3.7)
- **Phải:** `MENU` *(SHIFT: SETUP)* | `ON`

#### Khu vực 2: Phím chức năng khoa học (Lưới 6 cột × 4 hàng, 22 phím; hàng 1 để trống 2 ô giữa cho D-Pad)
| Hàng | Cột 1 | Cột 2 | Cột 3 | Cột 4 | Cột 5 | Cột 6 |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | `OPTN` | `CALC` *(SOLVE, `=`)* | *(Trống - D-Pad)* | *(Trống - D-Pad)* | `∫□` *(d/dx, `:`)* | `x` *(Σ, Π)* |
| **2** | `□/□` *(□ □/□, ÷R)* | `√□` *(³√)* | `x²` *(x³, DEC)* | `x^□` *(ⁿ√, HEX)* | `log_□` *(10^x, BIN)* | `ln` *(e^x, OCT)* |
| **3** | `(-)` *(log, A)* | `°'"` *(FACT, B)* | `x⁻¹` *(x!, C)* | `sin` *(sin⁻¹, D)* | `cos` *(cos⁻¹, E)* | `tan` *(tan⁻¹, F)* |
| **4** | `STO` *(RECALL)* | `ENG` *(SHIFT: ←; Complex: i, SHIFT ∠)* | `(` *(Abs, x)* | `)` *(`,`, y)* | `S⇔D` *(a b/c⇔d/c, z)* | `M+` *(M-, M)* |

*(Lưu ý: Trên máy thật, cụm D-Pad nằm giữa hàng 1, có 4 phím chức năng ở 2 bên là `OPTN`, `CALC` bên trái và `∫`, `x` bên phải).*

> **Cần đối chiếu trên máy thật** trước khi khóa `keymap.ts`: nhãn phụ của `√□`; vị trí `Σ`, `Π` trên phím `x`; `÷R`; `x`, `y`, `z` trên `(`, `)`, `S⇔D`; `log` trên `(-)`.

**Đếm 50 phím:** 4 phím hệ thống + 4 hướng D-Pad + 22 phím khoa học + 20 phím số. Nhãn in trên phím là `RanInt`, lệnh được chèn là `RanInt#(`. Trong `HEX`, chữ số `A–F` dùng lại lớp `alpha` của phím.

**Cấu trúc dữ liệu phím** (ghi trong `keymap.ts`): nhãn viết gộp trong các bảng chỉ để đọc nhanh, dữ liệu phải tách theo từng lớp.

```ts
interface KeyDef {
  id: string;
  primary: string;
  shift?: string;    // nhãn vàng
  alpha?: string;    // nhãn đỏ
  complex?: string;      // nhãn tím, dùng trong mode Complex
  complexShift?: string; // SHIFT trong mode Complex (ví dụ ∠ trên phím ENG)
  baseN?: string;    // nhãn xanh, dùng trong mode Base-N
}
```

#### Khu vực 3: Phím số & Phép toán cơ bản (Lưới 5 cột × 4 hàng)
| Hàng | Cột 1 | Cột 2 | Cột 3 | Cột 4 | Cột 5 |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | `7` *(CONST)* | `8` *(CONV)* | `9` *(RESET)* | `DEL` *(INS, UNDO)* | `AC` *(OFF)* |
| **2** | `4` | `5` | `6` | `×` *(nPr, GCD)* | `÷` *(nCr, LCM)* |
| **3** | `1` | `2` | `3` | `+` *(Pol, Int)* | `-` *(Rec, Intg)* |
| **4** | `0` *(Rnd)* | `.` *(Ran#, RanInt)* | `×10^x` *(π, e)* | `Ans` *(%, PreAns)* | `=` *(≈)* |

### 3.4. Menu, SETUP & RESET
Chọn mục bằng phím số hoặc con trỏ; thanh cuộn báo menu còn dài; `◀` quay từ menu con; `AC` đóng menu.

| Cài đặt `SETUP` | Giá trị (in đậm = mặc định) |
| :--- | :--- |
| Input/Output | **MathI/MathO**, MathI/DecimalO, LineI/LineO, LineI/DecimalO |
| Angle Unit | **Degree**, Radian, Gradian |
| Number Format | Fix 0–9, Sci 0–9, **Norm 1**, Norm 2 |
| Engineer Symbol | On, **Off** |
| Fraction Result | ab/c, **d/c** |
| Complex | **a+bi**, r∠θ |
| Statistics (cột Freq) | On, **Off** |
| Equation/Func (nghiệm phức) | **On**, Off |
| Table | f(x), **f(x),g(x)** |
| Recurring Dec | **On**, Off |
| Decimal Mark | **Dot**, Comma |
| Digit Separator | On, **Off** |
| Language | **English**, Tiếng Việt |
| Contrast | Thanh điều chỉnh độ tương phản |

| `RESET` | Tác dụng |
| :--- | :--- |
| Setup Data | Về cài đặt mặc định và mode Calculate (giữ Language, Contrast); xóa lịch sử |
| Memory | Xóa toàn bộ bộ nhớ (`Ans`, `M`, các biến). Simulator xóa cả `PreAns`, `MatA–D`, `VctA–D`, `MatAns`, `VctAns` (máy thật: **TBD**) |
| Initialize All | Xóa toàn bộ dữ liệu và cài đặt (giữ Language, Contrast) |

Máy thật tự tắt sau khoảng 10 phút không dùng (simulator: tùy chọn).

### 3.5. Khả Năng Tiếp Cận
- Nút đủ lớn để chạm, có trạng thái focus rõ khi dùng bàn phím, có `aria-label` cho từng phím.
- Không chỉ dùng màu để truyền đạt trạng thái (luôn kèm chỉ báo `S`, `A`, …).

### 3.6. Lưới MENU & Cây OPTN
- `MENU`: 12 biểu tượng xếp lưới 4 cột (3 hàng logic; số hàng nhìn thấy cùng lúc và cách cuộn: **TBD**). Chọn bằng con trỏ + `=`, hoặc bấm `1–9`, `A`, `B`, `C`. `A`, `B`, `C` là phím `(-)`, `°'"`, `x⁻¹`, bấm thẳng, không cần `ALPHA` (**TBD**).
- `OPTN` phụ thuộc mode. Các mục chính theo hướng dẫn Casio (thứ tự, số trang, phím số: **TBD**):

| Mode | Mục trong `OPTN` |
| :--- | :--- |
| Calculate | Hyperbolic Func, Angle Unit, Engineer Symbol |
| Complex | Conjugate, Argument, Real Part, Imaginary Part, `▶r∠θ`, `▶a+bi` |
| Matrix | Define Matrix, Edit Matrix, `MatA–D`, `MatAns`, Determinant, Transposition, Identity |
| Vector | Define Vector, Edit Vector, `VctA–D`, `VctAns`, Dot Product, Angle, Unit Vector |
| Statistics | Select Type, Editor, Data, 1-/2-Variable Calc, Regression Calc, Statistics Calc; khi tính: Summation, Variable, Min/Max, Norm Dist hoặc Regression |

Cây menu của các mode còn lại cần lập khi kiểm trên máy thật (**TBD**).

### 3.7. Thông Số Bố Cục & Vẽ LCD (lựa chọn của dự án)
Đây là chuẩn để dựng và nghiệm thu giao diện; không sao chép số đo của máy thật.

- **Khung thiết kế:** `360 × 660` đơn vị, lề 16 (lề dưới 32), khoảng cách giữa ba khối (LCD, khu vực 1–2, khu vực 3) là 16. **Không có khe dọc giữa các hàng phím** (`row-gap: 0`); khoảng hở nhìn thấy nằm bên trong ô. Tổng chiều cao: `16 + 108 + 16 + 240 + 16 + 232 + 32 = 660`. Toàn khung co giãn đồng tỉ lệ.
- **LCD:** `328 × 108`.
- **Khu vực 1–2:** một lưới 6 cột × 5 hàng, mỗi ô cao 48, khe ngang 8. Hàng 0: `SHIFT`, `ALPHA`, D-Pad (cột 3–4, hàng 0–1), `MENU`, `ON`. Hàng 1: `OPTN`, `CALC`, D-Pad, `∫□`, `x`. Hàng 2–4: 18 phím còn lại.
- **Khu vực 3:** lưới 5 cột × 4 hàng, mỗi ô cao 58, khe ngang 10.
- **Vùng chạm** là cả ô, gồm nhãn phụ.
- **Vẽ LCD:** Canvas 2D trên lưới logic `192 × 63` (tỉ lệ co vào khung thường không nguyên, nên không để CSS co ảnh đã tắt làm mượt). Thanh trạng thái cao 8 px logic, vùng chính 55 px.
  - `k = floor(rộng khung tính theo pixel thiết bị / 192)`; backing store `192k × 63k`, kích thước CSS `192k/dpr × 63k/dpr`, canh giữa khung: mỗi điểm logic là đúng `k × k` pixel.
  - Nếu cách này chỉ lấp dưới 85% khung (ví dụ màn hình `dpr = 1`): backing store dùng `k + 1`, co vừa khung bằng CSS và bật làm mượt.
  - Ngưỡng 85% là phương án tạm, chốt bằng bản thử ở `320×568` và `1366×768`. Bản thử so thêm một phương án: backing store đúng bằng kích thước khung theo pixel thiết bị, vẽ trực tiếp có khử răng cưa nhẹ (không co bằng CSS). Chọn phương án chữ nét nhất.
  - Ở `1366×768`, `dpr = 1`, khi co máy vừa màn hình thì khung LCD rộng không quá khoảng `358 px` (< `384 px` cần cho `k = 2`), nên luôn rơi vào nhánh dưới 85%. Nhánh làm mượt vì vậy là trường hợp chính trên PC phổ thông, không phải dự phòng.
- **Font:** bitmap tự vẽ, lưu thành glyph map TypeScript (mỗi ký tự là mảng hàng bit).
  - `6 × 10`: chữ số, toán, chữ không dấu. `4 × 6`: số mũ, cận, chỉ gồm chữ số và ký hiệu.
  - Tiếng Việt có dấu: bộ glyph riêng `6 × 12`, hàng chữ cao 13 px logic (4 hàng trong vùng chính). Không dùng `4 × 6` cho chữ có dấu. Mỗi hàng chứa tối đa 32 ký tự rộng 6 px, nên chuỗi tiếng Việt trong menu và thông báo phải vừa giới hạn này hoặc được xuống dòng. Bản thử LCD phải kiểm các chữ chồng dấu (`ế`, `ộ`, `ữ`, `ậ`, `Ặ`, `Ỗ`); nếu `6 × 12` không đọc rõ thì chỉnh cỡ glyph và số hàng trước khi vẽ đủ bộ.
  - Số dòng phụ thuộc chiều cao biểu thức; biểu thức cao hơn 55 px (phân số, căn lồng nhiều tầng) cuộn dọc theo con trỏ.
- **Trợ năng:** nội dung LCD được lặp lại bằng `plainText` trong một vùng DOM ẩn (`aria-live`).

---

## 4. Đặc Tả 12 Chế Độ Tính Toán (MENU Modes)

| Số | Tên chế độ | Tính năng cốt lõi cần triển khai |
| :---: | :--- | :--- |
| **1** | **Calculate** | Số học cơ bản, phân số, căn thức, lũy thừa, logarit, lượng giác, hyperbolic, đạo hàm tại 1 điểm, tích phân xác định, `Σ`, `Π`, `FACT`, `GCD/LCM`, `SOLVE` (Newton), `CALC` (thế biến), `Pol/Rec`, `S⇔D`. |
| **2** | **Complex** | Số phức dạng $a + bi$ và dạng cực $r\angle\theta$; liên hợp, module, argument, phần thực/ảo. |
| **3** | **Base-N** | Chuyển đổi và tính toán hệ `DEC`, `HEX`, `BIN`, `OCT`; phép toán logic `and`, `or`, `xor`, `xnor`, `Not`, `Neg`. |
| **4** | **Matrix** | Tối đa 4 ma trận (`MatA`–`MatD`), kích thước đến $4 \times 4$; định thức (`Det`), chuyển vị (`Trn`), ma trận nghịch đảo, đơn vị. |
| **5** | **Vector** | Tối đa 4 vector (`VctA`–`VctD`), 2D/3D; tích vô hướng, tích có hướng, góc giữa 2 vector, chuẩn hóa. |
| **6** | **Statistics** | Thống kê 1 biến & 2 biến; hồi quy tuyến tính, bậc 2, logarit, mũ `a·e^(bx)`, mũ `a·b^x`, lũy thừa, nghịch đảo; trung bình, độ lệch chuẩn, phương sai, trung vị, tứ phân vị. |
| **7** | **Distribution** | Phân phối chuẩn (Normal PD/CD/Inverse), nhị thức (Binomial PD/CD), Poisson (PD/CD). |
| **8** | **Table** | Tạo bảng giá trị cho `f(x)`, hoặc `f(x)` và `g(x)`, theo `Start`, `End`, `Step`. Tối đa 45 dòng (chỉ `f(x)`) hoặc 30 dòng (cả `f(x)` và `g(x)`). |
| **9** | **Equation/Func** | Giải hệ phương trình tuyến tính 2–4 ẩn; phương trình đa thức bậc 2–4 (kể cả nghiệm phức, tìm cực trị bậc 2/3). |
| **A** | **Inequality** | Giải bất phương trình bậc 2, 3, 4 (`>`, `<`, `≥`, `≤`). |
| **B** | **Verify** | Kiểm tra đẳng thức / bất đẳng thức là đúng hay sai; gán `Ans = 1` nếu đúng, `Ans = 0` nếu sai. |
| **C** | **Ratio** | Giải tỉ lệ thức $A : B = X : D$ hoặc $A : B = C : X$. |

### 4.1. Phạm Vi & Độ Chính Xác
- Phạm vi tính: `±1×10⁻⁹⁹` đến `±9.999999999×10⁹⁹`, hoặc `0`.
- Tràn trên (`|x| > 9.999999999×10⁹⁹` sau khi làm tròn 15 chữ số), kể cả ở kết quả trung gian → `Math ERROR`. Hành vi của máy thật trong khoảng đến `10¹⁰⁰`: **TBD**.
- Tràn dưới (`0 < |x| < 10⁻⁹⁹`) → đưa về `0`, không báo lỗi (**cần kiểm lại trên máy thật**).
- Độ chính xác hiệu dụng 15 chữ số có nghĩa như máy thật (tính trung gian bằng 30 chữ số theo Mục 1); nói chung ±1 ở chữ số thứ 10 cho một phép tính đơn.
- Miền đầu vào riêng của từng hàm (ví dụ `x!` với `0 ≤ x ≤ 69`) lấy theo bảng trong hướng dẫn Casio.
- Chồng số 10 mức (chỉ còn hiệu dụng 5 mức trong Complex), chồng lệnh 24 mức, chồng ma trận 3 mức, chồng vector 5 mức; vượt quá → `Stack ERROR`.

**Miền đầu vào của hàm:**

| Hàm | Miền đầu vào |
| :--- | :--- |
| `sin`, `cos` | Deg: `\|x\| < 9×10⁹`; Rad: `\|x\| < 157079632.7`; Gra: `\|x\| < 1×10¹⁰` |
| `tan` | Như `sin`, trừ Deg: `\|x\| = (2n−1)×90`; Rad: `\|x\| = (2n−1)×π/2`; Gra: `\|x\| = (2n−1)×100` |
| `sin⁻¹`, `cos⁻¹` | `\|x\| ≤ 1` |
| `tan⁻¹`, `tanh` | `\|x\| ≤ 9.999999999×10⁹⁹` |
| `sinh`, `cosh` | `\|x\| ≤ 230.2585092` |
| `sinh⁻¹` | `\|x\| ≤ 4.999999999×10⁹⁹` |
| `cosh⁻¹` | `1 ≤ x ≤ 4.999999999×10⁹⁹` |
| `tanh⁻¹` | `\|x\| ≤ 9.999999999×10⁻¹` |
| `log`, `ln` | `0 < x ≤ 9.999999999×10⁹⁹` |
| `10^x` | `−9.999999999×10⁹⁹ ≤ x ≤ 99.99999999` |
| `e^x` | `−9.999999999×10⁹⁹ ≤ x ≤ 230.2585092` |
| `√x` | `0 ≤ x < 1×10¹⁰⁰` |
| `x²` | `\|x\| < 1×10⁵⁰` |
| `x⁻¹` | `\|x\| < 1×10¹⁰⁰`, `x ≠ 0` |
| `³√x` | `\|x\| < 1×10¹⁰⁰` |
| `x!` | `0 ≤ x ≤ 69`, nguyên |
| `°'"` (nhập `a°b'c"`) | `\|a\|`, `b`, `c < 1×10¹⁰⁰`; `b`, `c ≥ 0` |
| Hiển thị lục thập phân | `\|x\| ≤ 9999999°59'59"`; ngoài miền thì hiện dạng thập phân |
| `Ran#` | Không có đối số; số giả ngẫu nhiên `0.000`–`0.999`, hiện dạng phân số ở `MathI/MathO` (theo hướng dẫn fx-570VN PLUS, **TBD**) |
| `nPr`, `nCr` | `n`, `r` nguyên, `0 ≤ r ≤ n < 1×10¹⁰`, không tràn |
| `Pol(x, y)` | `\|x\|`, `\|y\|`, `√(x²+y²) ≤ 9.999999999×10⁹⁹` |
| `Rec(r, θ)` | `0 ≤ r ≤ 9.999999999×10⁹⁹`; `θ` như `sin` |
| `x^y` | `x > 0`: `y·log x < 100`; `x = 0`: `y > 0`; `x < 0`: `y` nguyên hoặc `m/(2n+1)` (rút gọn phân số trước khi xét mẫu lẻ) và `y·log\|x\| < 100` |
| `ˣ√y` | `y > 0`: `x ≠ 0`, `(1/x)·log y < 100`; `y = 0`: `x > 0`; `y < 0`: `x = 2n+1` hoặc `(2n+1)/m` (`m`, `n` nguyên, `m ≠ 0`; rút gọn `x` trước khi xét tử lẻ), `(1/x)·log\|y\| < 100` |
| `RanInt#(a, b)` | `a`, `b` nguyên, `a < b`; `\|a\|`, `\|b\|`, `b−a < 1×10¹⁰`; số không nguyên hoặc `a ≥ b` → `Argument ERROR` (4.4) |
| `GCD`, `LCM` | Số nguyên có trị tuyệt đối `< 1×10¹⁰` (`LCM` không âm) |
| `log_a(b)` | `a > 0`, `a ≠ 1`, `b > 0` (điều kiện toán học) |
| `FACT` | Số nguyên dương tối đa 10 chữ số. Chỉ tách được thừa số nguyên tố tối đa 3 chữ số; phần còn lại `R < 1018081` (`1009²`) chắc chắn là số nguyên tố nên hiển thị bình thường, `R ≥ 1018081` để trong ngoặc (suy ra từ hai điều kiện trong hướng dẫn) |
| `÷R` | Không báo lỗi khi ngoài điều kiện chia dư: nếu số quá lớn, thương không nguyên dương, hoặc số dư không phải số nguyên/phân số dương thì tính như `÷` thường. Thương bằng 0 (`3 ÷R 5`) và số dư 0 (`6 ÷R 3`): **TBD** |

**`÷R` và bộ nhớ:**
- Thương ghi vào `E`, số dư vào `F`.
- Trong phép tính nhiều bước chỉ thương đi tiếp: `10 + 17 ÷R 6` được tính là `10 + 2`.
- `Ans` nhận thương, hoặc kết quả của cả biểu thức nếu còn bước sau (lựa chọn của dự án, **TBD**).
- `STO` từ kết quả `÷R` sang biến khác: biến đó và `E` nhận thương, `F` nhận dư. `STO F`: `F` nhận thương, số dư không được lưu.

Hướng dẫn Casio lưu ý: sai số tính toán bên trong có thể làm một kết quả không hiện được dạng `π`, hoặc kết quả đáng lẽ là thập phân lại hiện dạng `π`.

Vi phạm miền trong bảng báo `Math ERROR`, trừ các trường hợp ghi `Argument ERROR` ở 4.4.

**Cơ số âm với `x^y`, `ˣ√y`** (lựa chọn của dự án, **TBD**):
- Số thập phân hữu hạn do người dùng nhập được đổi sang `FractionValue` khi nằm trong giới hạn ở 2.4, nên `(−32)^0.2` được xét như `(−32)^(1/5)`.
- Rút gọn số mũ về `p/q` (với `ˣ√y`, số mũ là `1/x`). `q` chẵn → `Math ERROR`. `q` lẻ → tính `(−1)^p · |cơ số|^(p/q)`.
- Số mũ là `DecimalValue` nguyên thì xét như số nguyên. Số mũ không nguyên mà không có dạng phân số (`DecimalValue`, căn, `π`) → `Math ERROR`.
- Không gọi `Decimal.pow` với cơ số âm và số mũ không nguyên (kết quả là `NaN`).

Các ca biên `GCD(0,0)`, `LCM(0,n)`, `Pol(0,0)`: **TBD**.
Kiểm tra tràn áp dụng cho kết quả của từng phép toán người dùng thấy, không áp dụng cho bước trung gian bên trong một hàm: `Pol(1×10⁶⁰, 0)` hợp lệ dù `x² = 10¹²⁰`. Nếu dùng số JS thường ở bước này thì phải tính kiểu `hypot` (chia theo `max(|x|, |y|)`).

### 4.2. Định Dạng Kết Quả
Danh sách cài đặt và giá trị mặc định: xem 3.4. Tài liệu viết số bằng dấu chấm thập phân (mặc định của máy).

**Số và ký pháp**
- Hiển thị 10 chữ số, số mũ 2 chữ số.
- `Norm 1`: dùng dạng lũy thừa khi `|x| < 10⁻²` hoặc `|x| ≥ 10¹⁰`; `Norm 2`: khi `|x| < 10⁻⁹` hoặc `|x| ≥ 10¹⁰`. Số `0` luôn hiển thị là `0`.
- `Sci 0` là 10 chữ số có nghĩa, không phải 0 (theo quy ước Casio; **TBD** trên fx-580VN X).
- Engineer Symbol gồm 11 tiền tố: `m, μ, n, p, f, k, M, G, T, P, E`. Ngoài dải tiền tố (`< 10⁻¹⁵` hoặc `≥ 10²¹`) hiển thị không có ký hiệu (**TBD**).
- Digit Separator: nhóm ba chữ số của kết quả; ký tự phân cách và có áp dụng cho phần thập phân không: **TBD**.
- Khi dùng dấu phẩy thập phân, dấu phân cách nhiều kết quả là `;` (khi nhập vẫn luôn hiển thị dấu chấm).
- `Rnd` làm tròn cả giá trị nội bộ theo Number Format (Norm: 10 chữ số). Với `Fix 3`: `Rnd(10÷3)×3 = 9.999`, còn `10÷3×3 = 10.000`.

**Phân số và số thập phân tuần hoàn**
- Phân số có tổng số chữ số (kể cả ký hiệu phân tách) lớn hơn 10 được hiển thị dạng thập phân.
- Chỉ hiển thị dạng tuần hoàn khi Recurring Dec = `On` và tổng số chữ số của hỗn số (phần nguyên, tử, mẫu, ký hiệu phân tách) không quá 10 (kiểm lại khi Fraction Result là `d/c`). Khi `Off`, `S⇔D` chỉ chuyển giữa phân số và thập phân.
- Giới hạn độ dài chu kỳ, ví dụ `1/97` có chu kỳ 96 chữ số: **TBD**.

**Dạng √ và π**
- Chỉ có ở `MathI/MathO`. `=` cho dạng chính xác (nếu được), `SHIFT =` cho số thập phân.
- Dạng π áp dụng khi `|x| < 10⁶`.
- Ngưỡng hệ số của dạng √: tạm lấy theo fx-570VN PLUS (`±a√b ± d√e` với `1 ≤ a < 100`, `1 < b < 1000`, `0 ≤ d < 100`, `0 ≤ e < 1000`, mẫu `< 100`). **Cần kiểm lại trên fx-580VN X.**

### 4.3. Base-N (số nguyên 32 bit, bù hai)
| Hệ | Miền giá trị |
| :--- | :--- |
| `DEC` | `-2147483648` đến `2147483647` |
| `HEX` | Dương `0`–`7FFFFFFF`; âm `80000000`–`FFFFFFFF` |
| `OCT` | Dương `0`–`17777777777`; âm `20000000000`–`37777777777` |
| `BIN` | 32 bit; bit cao nhất là `1` thì là số âm |

- Kết quả vượt miền → `Math ERROR`; nhập chữ số sai hệ → `Syntax ERROR`.
- Không nhập phân số, số mũ; phần thập phân của kết quả bị cắt bỏ.
- Ở `HEX`, bấm thẳng phím `A–F`, không cần `ALPHA`.
- Phép chia cắt phần thập phân về phía 0: `−7 ÷ 2 = −3` (dùng chia của `BigInt` hoặc `Math.trunc`, không dùng `Math.floor`).
- Toán tử logic làm trên 32 bit có dấu, ví dụ `xnor` là `~(a ^ b)`. Với phép số học, kiểm tra miền **trước** khi ép về 32 bit, nếu không tràn số sẽ bị cuộn vòng thay vì báo `Math ERROR`.
- `Neg(` là phép bù hai (ở `DEC` chỉ là đổi dấu). Dấu âm nhập bằng phím nào ở `DEC` (phím `(-)` trùng chữ `A`): **TBD**.
- Xuất `HEX`/`OCT`/`BIN` của số âm: chuyển sang dạng không dấu 32 bit trước, `BigInt.asUintN(32, val)` với `bigint` (`val >>> 0` chỉ dùng được với `number`); nếu không `-1` ra `-1` thay vì `FFFFFFFF`.
- Biên bù hai: `Neg(−2147483648)` và `−2147483648 ÷ −1` → `Math ERROR` (riêng `Neg(80000000)` ở `HEX`: **TBD**).
- Cách xuống dòng hoặc cuộn khi `BIN` dài 32 bit trên LCD 192 px: **TBD**.

### 4.4. Xử Lý Lỗi
| Thông báo | Nguyên nhân chính |
| :--- | :--- |
| `Math ERROR` | Vượt phạm vi, sai miền đầu vào, chia cho 0 |
| `Syntax ERROR` | Sai cú pháp biểu thức |
| `Stack ERROR` | Vượt chồng số, chồng lệnh, chồng ma trận/vector |
| `Argument ERROR` | Hàm cần số nguyên nhận số không nguyên (`GCD`, `LCM`, `RanInt#`), hoặc `RanInt#(a, b)` với `a ≥ b` (lựa chọn của dự án, **TBD**; hướng dẫn chỉ ghi là đối số có vấn đề) |
| `Dimension ERROR` | Ma trận/vector chưa khai báo hoặc sai kích thước |
| `Variable ERROR` | `SOLVE` trên biểu thức không có biến |
| `Cannot Solve` | `SOLVE` không tìm được nghiệm |
| `Range ERROR` | Bảng `Table` vượt số dòng tối đa |
| `Time Out` | Đạo hàm, tích phân, phân phối không đạt điều kiện dừng |

Từ màn hình lỗi: `◀`/`▶` quay lại biểu thức với con trỏ tại vị trí lỗi; `AC` quay về màn hình tính toán và **xóa luôn phép tính bị lỗi**. Khi có lỗi, `Ans` giữ nguyên.

```ts
interface CalculatorError {
  code: "MATH" | "SYNTAX" | "STACK" | "ARGUMENT" | "DIMENSION" |
        "VARIABLE" | "CANNOT_SOLVE" | "RANGE" | "TIME_OUT";  // đúng thông báo của máy
  nodeId?: string;        // vị trí lỗi để đặt con trỏ
}
```

Khi lỗi không gắn được `nodeId` (ví dụ `Stack ERROR`, `Time Out`), đặt con trỏ ở cuối biểu thức (lựa chọn của dự án; vị trí trên máy thật **TBD**).

Cả 9 lỗi trên đều quay lại sửa được bằng `◀`/`▶` nên không cần cờ `recoverable`. `No Solution`, `Infinite Solution`, `All Real Numbers` là **kết quả** (`kind: "message"`), còn `ERROR` trong danh sách Distribution là **trạng thái ô**; cả hai không thuộc `CalculatorError`.

Lỗi riêng của simulator (dữ liệu lưu bị hỏng, lỗi nội bộ) xử lý tách khỏi nhóm trên, không giả làm thông báo của máy. Lỗi ở một mode không được làm hỏng trạng thái mode khác.

### 4.5. Bộ Nhớ & Lịch Sử
- `A–F, x, y, z, M, Ans`: giữ lại khi đổi mode, bấm `AC` và tắt máy.
- `Ans` được cập nhật khi tính bằng `=`, `SHIFT =`, `M+`, `M−` hoặc `STO`. Kết quả mới đẩy `Ans` cũ sang `PreAns`.
- `M+`/`M−`: `Ans` nhận giá trị của biểu thức vừa cộng/trừ, không phải giá trị mới của `M`.
- `STO` từ màn hình kết quả không đẩy trùng `Ans` sang `PreAns` (**TBD** trên máy thật).
- Trong biểu thức, `Pol` trả về `r`, `Rec` trả về `x`. `÷R` khi lùi về `÷` thường thì không ghi đè `E`, `F`.
- Sau khi có kết quả, bấm toán tử (`+`, `−`, `×`, `÷`…) thì máy tự chèn `Ans` vào đầu biểu thức mới.
- Gán `0` cho biến để xóa biến đó. Chỉ báo `M` hiện khi `M ≠ 0`. `RECALL` hiện bảng giá trị mọi biến (định dạng `Norm 1`).
- Lịch sử chỉ có ở Calculate, Complex, Base-N, Verify.
- Duyệt lịch sử: chỉ báo `▲`/`▼` cho biết còn mục phía trên/dưới; bấm `▲`/`▼` để cuộn. Khi đang xem một kết quả, `◀`/`▶` sửa biểu thức của mục đó. Trong khi soạn biểu thức, `▲`/`▼` ưu tiên di chuyển giữa các vùng xếp dọc (lựa chọn của dự án, **TBD**).
- Thao tác làm đổi biến ngoài lệnh `STO`: `÷R` (thương vào `E`, dư vào `F`), `Pol`/`Rec` (kết quả vào `x`, `y`), tạo bảng `Table` (đổi `x`).
- Phần ảo của `Ans` bị xóa khi chuyển từ Complex sang mode khác.
- Vào Base-N với `Ans` hoặc biến không nguyên: khi dùng thì cắt phần thập phân về phía 0; ngoài miền 32 bit → `Math ERROR`. Giá trị đã lưu không đổi cho đến khi được ghi mới (**TBD**).
- Dữ liệu trong trình soạn Statistics bị xóa khi rời mode Statistics, chuyển giữa 1 biến và 2 biến, hoặc đổi cài đặt Statistics; không lưu vào `localStorage`.
- `MatA–MatD`, `VctA–VctD`, `MatAns`, `VctAns`: tạm thiết kế giữ khi đổi mode và tải lại trang (**cần kiểm trên máy thật**).
- `PreAns`: chỉ dùng trong Calculate, bị xóa khi chuyển sang mode khác.
- Lịch sử tính toán: bị xóa khi bấm `ON`, đổi mode, đổi cài đặt Input/Output hoặc RESET. Khi đầy thì xóa phép tính cũ nhất (simulator tạm đặt `MAX_HISTORY = 50`).
- (Tùy chọn mở rộng, mặc định tắt) Bảng lịch sử riêng trên Desktop, không ảnh hưởng hành vi giả lập.

**Lưu trữ (Persistence):**

| Được lưu qua lần tải lại | Không lưu |
| :--- | :--- |
| `A–F, x, y, z, M, Ans`; `MatA–D`, `VctA–D`, `MatAns`, `VctAns`; cài đặt; mode hiện tại | `PreAns`, lịch sử, biểu thức đang nhập, modifier, menu, dữ liệu Statistics |

Tải lại trang được coi như tắt rồi bấm `ON` (lựa chọn của dự án, **TBD** so với máy thật).

Dữ liệu hỏng: chép nguyên bản thô sang một khóa sao lưu, khởi động bằng mặc định và báo người dùng.


```ts
interface StorageEnvelope<T> {
  version: number;   // phiên bản schema, có hàm migrate
  savedAt: number;
  data: T;
}
```

Giá trị lưu dưới dạng `SerializedCalcValue` (2.4). Kiểm tra dữ liệu trước khi dùng; dữ liệu hỏng thì về mặc định và báo người dùng; không ghi đè dữ liệu hợp lệ bằng dữ liệu dở dang; không lưu trạng thái tạm (modifier, menu đang mở); không thực thi nội dung đọc từ storage.

### 4.6. Phương Pháp Số
| Chức năng | Phương pháp (theo hướng dẫn Casio) | Ghi chú khi triển khai |
| :--- | :--- | :--- |
| Tích phân | Gauss-Kronrod | `tol` mặc định `1×10⁻⁵`, nên từ `1×10⁻¹⁴` trở lên, chỉ nhập được ở `LineI`. Chia đoạn thích ứng (lựa chọn của dự án); không đạt điều kiện dừng → `Time Out`. |
| Đạo hàm | Sai phân trung tâm | `tol` mặc định `1×10⁻¹⁰`, chỉ nhập được ở `LineI`; hướng dẫn yêu cầu Radian cho hàm lượng giác: simulator không báo lỗi và không tự đổi đơn vị, cứ tính theo đơn vị đang đặt; không đạt điều kiện dừng → `Time Out`. |
| `SOLVE` | Newton | Chỉ có trong Calculate. Cho nhập giá trị đầu; hiển thị nghiệm (dạng thập phân) và phần dư `L−R`. Hết số lần lặp mặc định → hỏi `Continue:[=]`; không thu được nghiệm → `Cannot Solve`. |

- Tích phân và đạo hàm: không được dùng `∫`, `d/dx`, `Σ`, `Π` bên trong `f(x)`, cận, điểm lấy đạo hàm hoặc `tol`; không được dùng `Pol`, `Rec`, `÷R` bên trong `f(x)`.
- Có thể thêm phương án dự phòng cho `SOLVE` (ví dụ chia đôi), nhưng mặc định tắt vì sẽ làm kết quả khác máy thật.
- `SOLVE` không dùng được với biểu thức chứa `Σ`, `Π`, `Pol`, `Rec`, `÷R` hoặc đa câu lệnh.
- `Σ`: `a`, `b` nguyên, `−1×10¹⁰ < a ≤ b < 1×10¹⁰`; `Π`: `a`, `b` nguyên, `a ≤ b < 1×10¹⁰` (hướng dẫn chỉ nêu cận trên; simulator áp thêm `a > −1×10¹⁰` cho đồng bộ với `Σ`); bước cố định 1. Không lồng `∫`, `d/dx`, `Σ`, `Π` trong `f(x)` hoặc cận.
- `AC` ngắt phép tính tích phân, đạo hàm, `Σ`, `Π` đang chạy.

```ts
interface IntegrationConfig {
  tolerance: Decimal;       // mặc định 1e-5
  maxSubdivisions: number;  // mặc định 1000 đoạn con; quy tắc Gauss-Kronrod 7–15 điểm
}
interface DifferentiationConfig {
  tolerance: Decimal;       // mặc định 1e-10
  maxIterations: number;    // mặc định 20 lần giảm bước
}
interface SolveConfig {
  maxIterations: number;    // mặc định 50; hết thì hỏi Continue:[=]
  tolerance: Decimal;       // mặc định |L−R| ≤ 1e-14 × max(1, |L|, |R|)
}
```

- `tol ≤ 0` hoặc `tol < 1×10⁻¹⁴`: phải từ chối; thông báo cụ thể của máy **TBD**.
- `Σ`, `Π` với `a > b` hoặc cận không nguyên: báo lỗi (dự kiến `Math ERROR`, **TBD**).
- Khoảng quá lớn (ví dụ 1 đến 10⁹): máy thật chỉ dùng `Time Out` cho đạo hàm, tích phân, phân phối, nên không giả thông báo này cho `Σ`, `Π`. Người dùng ngắt bằng `AC`; giới hạn an toàn của simulator (nếu có) báo riêng.
- Luồng `SOLVE`: hỏi giá trị từng biến trong phương trình (giá trị nhập cho biến cần giải là giá trị khởi đầu) → chọn biến cần giải → giải.
- `SOLVE`: biểu thức không có `=` được hiểu là `biểu thức = 0`; giá trị nhắc được điền sẵn từ biến hiện có; nghiệm ghi lại vào biến đã giải (**TBD**); `∫`, `d/dx` không nằm trong danh sách cấm nên được phép dùng.

Cần có test cho: cận bằng nhau, cận đảo ngược, điểm gián đoạn, hàm không xác định trong khoảng, điểm không khả vi, đạo hàm gần 0 khi `SOLVE`.

**Thuật toán các mode** (lựa chọn của dự án; kết quả phải đối chiếu máy thật):

| Chức năng | Thuật toán |
| :--- | :--- |
| Hệ tuyến tính 2–4 ẩn, `Det`, `x⁻¹` ma trận | Khử Gauss với phân số chính xác khi đầu vào chính xác, nếu không dùng `Decimal` chọn phần tử trội |
| Đa thức bậc 2–4 | Tách nghiệm bội bằng phân tích không chính phương (hệ số hữu tỉ), tìm nghiệm hữu tỉ, bậc 2 dùng công thức nghiệm, phần còn lại dùng Aberth–Ehrlich 30 chữ số |
| Bất phương trình | Tìm nghiệm thực kèm bội như trên rồi xét dấu từng khoảng |
| Cực trị bậc 2, 3 | Nghiệm của đạo hàm |
| Hồi quy | Bình phương tối thiểu; mũ, lũy thừa, log, nghịch đảo tuyến tính hóa bằng `ln x`, `ln y`, `1/x`; bậc 2 giải hệ 3 ẩn |
| Tứ phân vị | `Q1`, `Q3` là trung vị của nửa dưới, nửa trên; `n` lẻ thì bỏ phần tử giữa (**TBD**) |
| Normal PD / CD | Công thức trực tiếp; CD dùng chuỗi `erf` khi `\|z\| < 3`, phân số liên tục khi lớn hơn |
| Inverse Normal | Newton có chặn bằng chia đôi |
| Binomial, Poisson | Truy hồi từng số hạng bằng `Decimal`; quá `10⁶` số hạng → `Time Out` |

**Phân phối chuẩn trong Statistics** (dữ liệu 1 biến), với `φ(u) = e^(−u²/2) / √(2π)`:
- `x▶t`: `t = (x − x̄) / σx`; `σx = 0` → `Math ERROR`.
- `P(t)` = tích phân `φ` từ `−∞` đến `t`.
- `Q(t)` = tích phân `φ` từ `0` đến `|t|`.
- `R(t)` = tích phân `φ` từ `t` đến `+∞`.

**Làm tròn:** mọi phép làm tròn (15 chữ số khi lưu, `Fix`, `Sci`, `Norm`, `Rnd`) dùng kiểu nửa làm tròn ra xa 0 (`Decimal.ROUND_HALF_UP`), **TBD** so với máy thật.

### 4.7. Chi Tiết Từng Mode

| Mode | Đặc tả bổ sung |
| :--- | :--- |
| **Calculate** | Có đa câu lệnh `:`, `CALC` (dùng cả ở Complex), `FACT` (số nguyên dương ≤ 10 chữ số), `÷R`, độ-phút-giây, `%`, ký pháp kỹ thuật `ENG`, hyperbolic. `Pol`/`Rec` còn dùng được ở Statistics, Matrix, Vector; `θ` của `Pol` trong `(−180°, 180°]`, `(−π, π]` hoặc `(−200, 200]` theo đơn vị góc (bản tiếng Việt in `< 180°`; kiểm `Pol(−1, 0)`). |
| **Complex** | `Conjg`, `Abs`, `Arg`, `ReP`, `ImP`, `▶r∠θ`, `▶a+bi`; `(a+bi)ⁿ` với `n` nguyên, `\|n\| < 1×10¹⁰`; `θ` và `Arg` trong `(−180°, 180°]`, `(−π, π]` hoặc `(−200, 200]` theo đơn vị góc; lượng giác, log, mũ chỉ nhận đối số thực. Căn hoặc lũy thừa không nguyên của số có phần ảo khác 0 → `Math ERROR` (**TBD**); `√` số thực âm trong Complex: **TBD**. |
| **Base-N** | Vào mode mặc định `DEC`; tiền tố `d`, `h`, `b`, `o` để trộn hệ; `Neg` là bù hai, `Not` là đảo bit. |
| **Matrix** | `MatA`–`MatD`, `MatAns`; cộng, trừ, nhân, nhân vô hướng, `Det`, `Trn`, `Identity(n)` (`n` nguyên, 1–4), `x⁻¹` (`Det = 0` → `Math ERROR`), `x²`, `x³`; `Abs(MatA)` là trị tuyệt đối từng phần tử, không phải định thức; sao chép giữa các biến. |
| **Vector** | `VctA`–`VctD`, `VctAns`; cộng, trừ, nhân vô hướng, `•`, `×`, `Abs`, `Angle`, `UnitV`. `×` của hai vector 2D coi như `(a, b, 0)` và trả vector 3D (**TBD**). `Angle`, `UnitV` với vector 0 → `Math ERROR`. |
| **Statistics** | 1 biến: 160 dòng (80 nếu bật Freq); 2 biến: 80 dòng (53 nếu bật Freq). `n`, `x̄`, `Σx`, `Σx²`, `σx` (chia `n`), `sx` (chia `n−1`), `min`, `Q1`, `Med`, `Q3`, `max`, `P(`, `Q(`, `R(`, `▶t`, `σ²x`, `s²x`. 2 biến có thêm `ȳ`, `Σy`, `Σy²`, `σ²y`, `σy`, `s²y`, `sy`, `Σxy`, `Σx³`, `Σx²y`, `Σx⁴`, `min(y)`, `max(y)`. Hồi quy bậc 2: `a`, `b`, `c`, `x̂1`, `x̂2`, `ŷ`, không có `r`; các hồi quy khác: `a`, `b`, `r`, `x̂`, `ŷ`. Miền dữ liệu: ln: `x > 0`; hai dạng mũ: `y > 0`; lũy thừa: `x > 0`, `y > 0`; nghịch đảo: `x ≠ 0`. Freq mặc định 1, không âm. Cách tính tứ phân vị: **TBD**. |
| **Distribution** | 7 loại: Normal PD/CD, Inverse Normal, Binomial PD/CD, Poisson PD/CD. Binomial và Poisson nhập một `x` hoặc danh sách tối đa 45 giá trị. `σ > 0`, `0 ≤ p ≤ 1`, `0 ≤ Area ≤ 1` (theo hướng dẫn; kết quả tại đúng 0 và 1: **TBD**); `N`, `x` nguyên, `N ≥ 0`, `x ≥ 0`, `λ > 0` (giả định, **TBD**); `x > N` ở Binomial trả xác suất theo toán học hay báo lỗi: **TBD**. Hướng dẫn công bố độ chính xác **đến 6 chữ số có nghĩa** cho phân phối, dù màn hình có thể hiện nhiều chữ số hơn. Kết quả đơn được lưu vào `Ans`; giá trị ngoài miền trong danh sách hiện `ERROR`. |
| **Table** | Mặc định `Start = 1`, `End = 5`, `Step = 1`; sửa được ô `x`. Đổi Input/Output thì hàm đã nhập bị xóa; đổi `f(x)` ↔ `f(x),g(x)` có xóa không: **TBD**. `Step = 0` hoặc sai chiều: **TBD**. |
| **Equation/Func** | Hệ tuyến tính 2–4 ẩn, đa thức bậc 2–4 (không có mục phương trình bậc nhất). Thông báo `No Solution` / `Infinite Solution`; nghiệm dạng `√` chỉ ở Polynomial với `MathI/MathO`; bậc 2 hiện thêm cực trị; bậc 3 chỉ hiện khi có cực trị thực (`b² − 3ac > 0`). Tắt nghiệm phức mà không có nghiệm thực thì hiện thông báo (chuỗi **TBD**). Hệ số bậc cao nhất `a = 0`: báo lỗi (loại lỗi **TBD**). Đổi loại phương trình thì hệ số về 0; gán được nghiệm vào biến. |
| **Inequality** | Bậc 2–4 với `>`, `<`, `≥`, `≤`; nghiệm đặc biệt `All Real Numbers`, `No Solution`; phải xử lý nghiệm điểm cô lập: `(x−1)² ≤ 0` → `x = 1`, `(x−1)² > 0` → `x ≠ 1` (cách hiển thị **TBD**). `a = 0`: **TBD**. |
| **Verify** | `True`/`False`; cho phép chuỗi quan hệ cùng chiều (`log 2 < log 3 < log 4`). Chuỗi ngược chiều (`5 ≤ 6 ≥ 4`) hoặc trộn `≠` với quan hệ khác → `Syntax ERROR`. Trộn `=` với `<`/`≤` (`1 = 1 < 2`) và sai số khi so sánh giá trị gần đúng: **TBD**. |
| **Ratio** | Chỉ tìm `X`; mỗi hệ số tối đa 10 chữ số; bất kỳ hệ số nào bằng 0 → `Math ERROR`. |

`CONST` có 47 hằng số (giá trị CODATA 2014), `CONV` theo NIST SP 811 (2008). Phải nhập đúng giá trị in trong hướng dẫn Casio, không thay bằng số liệu mới hơn.

Danh sách đầy đủ: Phụ lục A (`CONST`) và Phụ lục B (`CONV`).

Khi viết đặc tả riêng cho một mode, ghi đủ: chức năng, dữ liệu vào/ra, quy tắc nhập, công thức và thuật toán, điều kiện lỗi, hiển thị, lưu dữ liệu, test đối chiếu máy thật.

---

## 5. Thiết Kế Cấu Trúc Dữ Liệu & Thư Mục Mã Nguồn

```text
fx580-simulator/
├── public/
│   ├── manifest.json            # Cấu hình PWA (cài lên màn hình chính)
│   └── sounds/click.wav         # Âm bấm phím, phát qua Web Audio API (tùy chọn tắt/bật)
├── src/
│   ├── assets/                  # Font bitmap LCD (tự vẽ), icon trạng thái, SVG phím
│   ├── engine/                  # Lõi toán học độc lập (không phụ thuộc UI, store, trình duyệt)
│   │   ├── expression/          # Kiểu cây soạn thảo (EditorNode), đầu vào của parser
│   │   ├── ast/                 # Kiểu AST ngữ nghĩa (Fraction, Power, Sqrt, Int...)
│   │   ├── parser/              # Cây soạn thảo -> AST (Shunting-Yard)
│   │   ├── evaluator/           # Exact & Numeric evaluator
│   │   ├── exact/               # Phân số, căn, π, số phức, serialize
│   │   ├── numerical/           # Gauss-Kronrod, sai phân trung tâm, Newton
│   │   ├── modes/               # Phép tính riêng cho Matrix, Vector, Eq, Base-N, Stat, Dist, Verify...
│   │   ├── formatter/           # Kết quả -> FormattedResult
│   │   ├── errors/              # CalculatorError
│   │   └── constants/           # Bảng hằng số vật lý (CONST) & chuyển đổi đơn vị (CONV)
│   ├── application/
│   │   ├── editor/              # Sửa cây soạn thảo & con trỏ (hàm thuần, test không cần Zustand)
│   │   ├── modes/               # Mode Manager
│   │   ├── memory/              # Memory Manager
│   │   └── settings/            # Settings Manager
│   ├── interaction/             # Key Dispatcher, ánh xạ phím, âm thanh & rung
│   ├── workers/
│   │   └── engine.worker.ts     # Chạy engine trong Web Worker
│   ├── store/
│   │   ├── useCalcStore.ts      # Zustand: cây soạn thảo, cursor, mode, modifier ('none'|'shift'|'alpha'|'sto'), memory, history, lastError, powerState, screenMode, overlayStack
│   │   │                        # overlayStack: MENU, SETUP, OPTN, CONST, CONV, RecallView, CalcPrompt, SolvePrompt, SolveContinue,
│   │   │                        #   trình nhập Matrix/Vector/Stat/Table/Dist/Equation/Inequality/Ratio, màn hình lỗi
│   │   └── useSettingsStore.ts  # Cấu hình (Deg/Rad/Gra, Fix/Sci/Norm, Input/Output, ngôn ngữ, âm thanh, rung)
│   ├── components/
│   │   ├── Display/             # LCDScreen (canvas), StatusBar, AstRenderer, Cursor
│   │   ├── Keypad/              # KeyButton, DPad, KeypadLayout, keymap.ts
│   │   └── Shell/               # CalculatorBody (responsive Desktop/Mobile)
│   ├── persistence/             # StorageEnvelope, kiểm tra & migrate
│   ├── config/                  # Cây menu MENU / SETUP / OPTN (dữ liệu khai báo)
│   ├── i18n/                    # Chuỗi hiển thị English / Tiếng Việt (menu, thông báo lỗi, kết quả Verify)
│   ├── hooks/
│   │   ├── useKeyboardMap.ts    # Mapping bàn phím máy tính (Enter = `=`, Esc = `AC`...)
│   │   └── useHaptics.ts        # Rung phản hồi trên điện thoại
│   ├── App.tsx
│   └── main.tsx
├── tests/                       # unit/ integration/ e2e/ hardware/ regression/
├── docs/                        # đặc tả, thuật toán, decisions/ (ADR)
├── package.json
└── vite.config.ts
```

Service Worker phải precache `sounds/click.wav` và font LCD để chạy offline đầy đủ.

**Con trỏ:** nhịp nhấp nháy nằm trong CSS hoặc state cục bộ của `Cursor`, không cập nhật Zustand mỗi 500 ms.

**Quy ước mã nguồn:** TypeScript `strict`, ESLint, Prettier; `PascalCase` cho class/type, `camelCase` cho biến/hàm, `UPPER_SNAKE_CASE` cho hằng; không đặt logic tính toán trong component; tránh phụ thuộc vòng. Git: nhánh `main` ổn định, làm việc trên `feature/*`, `fix/*`.

---

## 6. Cơ Chế Tối Ưu Đa Nền Tảng (Desktop & Mobile)

1. **Responsive Tỉ Lệ Chuẩn:**
   - **Mobile:** Máy tính chiếm toàn bộ viewport (`100dvh`), vô hiệu hóa `user-select`, `touch-action: manipulation` để tránh bị zoom đúp khi bấm nhanh.
   - **PWA trên iOS:** thêm `viewport-fit=cover`, chừa lề bằng `env(safe-area-inset-*)`, đặt `overscroll-behavior: none`.
   - **Bố cục phím:** theo 3.7; khu vực 1 và 2 dùng chung một lưới CSS Grid 6 cột để D-Pad không lệch hàng khi co giãn.
   - **Desktop:** Căn giữa màn hình với kích thước cố định dễ nhìn, có thể bật thêm thanh công cụ bên cạnh (hiển thị lịch sử tính toán, phím tắt bàn phím, tùy chỉnh âm thanh).
   - **Màn hình thấp** (xoay ngang, split-screen, chạy trong tab trình duyệt): khung cùng hàng bánh răng cao `660 + 44 = 704` đơn vị; ô phím nhỏ nhất `48` đơn vị. Tỉ lệ `s = min(rộng / 360, max(cao / 704, 38 / 48))`, với `rộng`, `cao` là phần khả dụng sau khi trừ safe-area. Không co dưới mức ô phím `38 px`; khi đó (cao dưới khoảng `558 px`) cho cuộn dọc. `100dvh` không được cắt mất phím.
2. **Hỗ trợ bàn phím vật lý (PC):**
   - `0-9`, `.`, `+`, `-`, `*`, `/`, `(`, `)`: Nhập trực tiếp.
   - `Enter` $\rightarrow$ `=`, `Backspace` $\rightarrow$ `DEL`, `Escape` $\rightarrow$ `AC`, Phím mũi tên $\rightarrow$ D-Pad.
   - **Bỏ qua tổ hợp của trình duyệt / hệ điều hành:** ngay đầu handler, nếu `event.ctrlKey`, `event.metaKey` hoặc `event.altKey` thì thoát, không gọi `preventDefault()` (`Ctrl+C`, `Ctrl+R`, `Ctrl+L`, `Ctrl+P`…). Ngoại lệ: `event.getModifierState('AltGraph')`, vì nhiều bố cục bàn phím cần `AltGr` để gõ `[`, `]`, `\` và Windows báo `AltGr` như `Ctrl+Alt`.
   - `Shift` + `S/O/T` $\rightarrow$ Hàm lượng giác ngược (cùng phím với `s`, `o`, `t`).
   - Lựa chọn của dự án: `s`, `o`, `t` → `sin`, `cos`, `tan` (vì `c` đã là biến `C`); `p` → `π`; `Shift` + `E` → hằng số `e` (`e` không `Shift` là biến `E`; tránh `Alt+E` vì mở menu trình duyệt hoặc là dead key trên macOS).
   - Xử lý ký tự `^` (`x^□`), `!` (`x!`), `%`, `=` theo `event.key` **trước** nhánh chữ cái + `event.shiftKey`.
   - `Enter` là phím thực thi `=`; ký tự `=` chèn dấu `=` vào biểu thức (như `ALPHA CALC`, dùng cho `SOLVE` và Verify), ở ngữ cảnh không cho phép thì bỏ qua.
   - `-` là phím `−` (kể cả khi đứng đầu biểu thức); `_` (`Shift` + `-`) là phím `(-)`.
   - Phân biệt chữ cái bằng cờ `event.shiftKey`, không dựa vào chữ hoa/thường (tránh lỗi khi bật Caps Lock): so sánh `event.key.toLowerCase()`; có `Shift` + `s/o/t/e/l/i/m` là tổ hợp ở trên và trong bảng dưới, không có `Shift` thì `a–f`, `x`, `y`, `z`, `m` là biến nhớ.
   - Bỏ qua `event.repeat` để giữ phím không lặp thao tác và âm `click.wav`, trừ các phím mũi tên (vẫn lặp để di chuyển con trỏ).
   - Đọc ký tự qua `event.key` để `Shift` dùng gõ `*`, `(`, `)`, `+` không bị hiểu là phím `SHIFT` của máy tính.

   **Phím tắt cho các phím còn lại** (lựa chọn của dự án; bấm lần lượt như trên máy, ví dụ `q` rồi `\` là `SOLVE`):

   | Phím PC | Phím máy | Phím PC | Phím máy |
   | :---: | :--- | :---: | :--- |
   | `q` | `SHIFT` | `u` | `□/□` |
   | `w` | `ALPHA` | `v` | `√□` |
   | `n` | `MENU` | `l` | `ln` |
   | `k` | `OPTN` | `'` | `°'"` |
   | `Home` | `ON` | `g` | `×10^x` |
   | `r` | `STO` | `j` | `Ans` |
   | `i` | `M+` | `h` | `S⇔D` |
   | `\` | `CALC` | `;` | `ENG` |
   | `[` | `x²` | `]` | `x⁻¹` |
   | `Shift` + `L` | `log_□` | `Shift` + `I` | `∫□` |
   | `Shift` + `M` | `M+` | | |

   `Shift` + `Enter` là `SHIFT =`. Ký tự `,`, `:`, `<`, `>` được chèn trực tiếp ở ngữ cảnh cho phép; `#` chèn `≠`; `<` hoặc `>` rồi `=` thành `≤` / `≥`. `OFF`: `q` rồi `Escape`. **Riêng mode Complex:** `i` chèn đơn vị ảo `i` (như bấm phím `ENG`), không phải `M+`; dùng `Shift` + `M` cho `M+`, `q` rồi `Shift` + `M` cho `M−`. Danh sách này hiện trong bảng simulator.

3. **Âm bấm phím:** tải `sounds/click.wav`, giải mã bằng `decodeAudioData`, phát qua Web Audio API. Gọi `AudioContext.resume()` ở lần chạm đầu tiên (bắt buộc trên iOS Safari). Nếu tải hoặc `decodeAudioData` thất bại thì bắt lỗi và tắt âm; thao tác phím không được phụ thuộc vào âm thanh. Khởi tạo `AudioContext` ở lần tương tác đầu tiên (chạm, chuột hoặc phím). Trên iOS, nút gạt im lặng có thể tắt cả Web Audio; đây không phải lỗi.
4. **Phản hồi xúc giác (Mobile):**
   - Dùng `navigator.vibrate(10)` (Android) hoặc hiệu ứng nhấn lún CSS (`active:translate-y-[1px] active:scale-[0.98]`) để tạo cảm giác bấm giống phím cứng.

**Bảng simulator** (cài đặt không có trên máy thật): mở bằng nút bánh răng nằm ngoài thân máy, hàng riêng cao 44 đơn vị phía trên khung 3.7. Gồm: âm thanh (mặc định bật), rung (bật), tự tắt sau 10 phút (tắt), lịch sử bên cạnh (tắt, chỉ trên Desktop), phím tắt. Lưu riêng, `RESET` của máy không xóa.

5. **Cập nhật PWA:** có chiến lược cache và cơ chế báo phiên bản mới; cache cũ không được xung đột với schema dữ liệu mới.
6. **Mục tiêu hiệu năng** (cần đo, chưa phải cam kết): 60 FPS; phép tính thường < 100 ms; chuyển mode < 200 ms; khôi phục dữ liệu < 500 ms.
7. **An toàn & riêng tư:**
   - Không dùng `eval` / `new Function`; chỉ tính qua Tokenizer và Parser.
   - Giới hạn độ dài biểu thức, độ sâu và số node AST, thời gian tính. Giá trị tạm: `MAX_AST_DEPTH = 64`, `MAX_AST_NODES = 512`, `MAX_EVAL_TIME_MS = 30000` (quá hạn thì báo thông báo riêng của simulator, không giả `Time Out`).
   - Tính toán hoàn toàn trên thiết bị, không gửi dữ liệu người dùng lên máy chủ.
   - Kiểm tra giấy phép thư viện bên thứ ba; ghi rõ đây là dự án mô phỏng độc lập, không phải sản phẩm của Casio.

---

## 7. Lộ Trình Phát Triển (Roadmap)

MVP là bản phát hành được ở cuối Giai đoạn 2. Mỗi giai đoạn chỉ đóng khi đạt điều kiện hoàn thành và test tự động đều qua.

| Giai đoạn | Nội dung | Điều kiện hoàn thành |
| :--- | :--- | :--- |
| **0. Kiểm chứng & bản thử** | Chuẩn bị máy fx-580VN X thật; tạo repo công khai `fx580-simulator` kèm `README.md`, `LICENSE`, `.gitignore`; kiểm TBD ảnh hưởng kiến trúc: `keymap.ts`, con trỏ, `DEL`/`UNDO`, `SHIFT`/`ALPHA`, giới hạn byte, đếm chồng, dữ liệu còn lại sau khi tắt. Ưu tiên 6 mục chặn kiến trúc: nhãn phụ trong `keymap.ts`; `DEL`/`UNDO` trong phân số, căn; bấm `SHIFT`/`ALPHA` liên tiếp; tự chèn ngoặc `6÷2(1+2)(3)`; nhập số âm ở Base-N; `▲`/`▼` giữa con trỏ và lịch sử. Chốt `EditorNode` (2.5) trước khi viết Editor và Parser. Khi chưa có máy thật, hướng dẫn Casio hoặc video dùng máy được làm căn cứ tạm (ghi rõ nguồn trong ADR); mục đó vẫn giữ **TBD**. Bản thử trình soạn thảo và bản thử LCD 3.7 (gồm tiếng Việt chồng dấu và các phương án co canvas); làm bản thử LCD sớm, đo cả `1366×768` với `dpr = 1` | Mỗi TBD trên có kết quả hoặc phương án tạm ghi ADR; hai bản thử đọc được, sửa được biểu thức lồng 3 tầng |
| **1. Khung UI & nhập liệu** | Vỏ máy, 50 phím, LCD + thanh trạng thái, cây soạn thảo, con trỏ, `DEL`, `AC`, `UNDO`, `INS`, `MathI` và `LineI`, khung `MENU`/`SETUP`/`OPTN`, phím tắt PC, `i18n`, Vitest, CI | Nhập và sửa được mọi mẫu của Calculate trên Desktop và Mobile |
| **2. Calculate (MVP)** | Parser, lõi chính xác + `Decimal.js`, lượng giác, định dạng, `S⇔D`, tuần hoàn, độ-phút-giây, `%`, `ENG`, biến nhớ, `STO`/`RECALL`, `M+`, lịch sử, đa câu lệnh, `CALC`, `SOLVE`, đạo hàm, tích phân, `Σ`, `Π`, `Pol`/`Rec`, `FACT`, `GCD`/`LCM`, `÷R`, `CONST`, `CONV`, `RESET`, lỗi, Web Worker, lưu dữ liệu, PWA offline cơ bản | Test của Calculate qua; không còn lỗi S1, S2 (Mục 9) |
| **3. Mode nâng cao** | Lần lượt: **Complex** (Equation/Func cần số phức), **Equation/Func**, **Base-N**, **Matrix**, **Vector**, **Inequality**, **Table**, **Verify**, **Ratio** | Mỗi mode có test ở 8.4 qua trước khi sang mode kế |
| **4. Thống kê & phân phối** | **Statistics**, **Distribution** | Test 8.4 qua |
| **5. Phát hành** | Cập nhật PWA, âm thanh, rung, bảng simulator, hoàn thiện tiếng Việt, tối ưu, đối chiếu máy thật | Đạt Mục 9 |

Không triển khai đồng thời nhiều mode khi trình soạn thảo, lõi số, Parser và quản lý trạng thái chưa ổn định.

**Triển khai:** GitHub Actions build và đưa lên GitHub Pages từ nhánh `main`. Vite đặt `base: '/fx580-simulator/'`; `start_url` và `scope` của PWA dùng cùng đường dẫn.

**CI/CD:** `Type check → Lint → Unit test → Integration test → Build → E2E test → Deploy` (Unit/Integration: Vitest; E2E: Playwright). Không phát hành nếu có bước thất bại.

**Quyết định kiến trúc (ADR)** ghi bối cảnh, phương án, lý do, hệ quả cho: framework; state; AST; hệ số học và thư viện thập phân; persistence; PWA; thuật toán số.

---

## 8. Quy Tắc Kiểm Thử (Test Cases Bắt Buộc)

### 8.1. Các Lớp Kiểm Thử
- **Unit:** hệ số, tokenizer, parser, evaluator, formatter, bộ nhớ, trạng thái, phương pháp số, từng mode.
- **Integration:** editor ↔ parser ↔ evaluator ↔ formatter; application ↔ bộ nhớ ↔ persistence.
- **UI / E2E:** phím, modifier, con trỏ, menu, cuộn, lỗi. Mỗi kịch bản ghi trạng thái đầu, chuỗi phím, kết quả mong đợi, trạng thái cuối.
- **Đối chiếu phần cứng:** ghi model, cấu hình máy, chuỗi phím, ảnh màn hình, kết quả máy, kết quả simulator, sai khác, kết luận.
- **Hồi quy:** mỗi lỗi đã sửa có một test; không sửa hay xóa test cũ chỉ để bộ test qua.
- **Độ bao phủ mục tiêu** (đề xuất): hệ số và parser 95%; evaluator, bộ nhớ, trạng thái 90%; các mode 85%; UI 80%. Độ bao phủ không thay thế kiểm tra trên máy thật.

### 8.2. Test Case Cốt Lõi
- Độ ưu tiên phép toán ngầm: `6 ÷ 2(1 + 2)` phải đúng theo quy ước ClassWiz (`1`).
- Tính chính xác phân số & căn thức: $\frac{1}{\sqrt{2}}$ phải trả về $\frac{\sqrt{2}}{2}$, `S⇔D` chuyển đổi qua lại `0.7071067812`.
- Sai số số học: `0.1 + 0.2 = 0.3` (không được ra `0.30000000000000004`).
- Bảo toàn trạng thái: tải lại trang giữ đúng những gì ghi ở bảng lưu trữ 4.5 (biến, ma trận, vector, cài đặt, mode) và không giữ lịch sử, `PreAns`, biểu thức đang nhập.
- Nối phép tính: `1 ÷ 3`, rồi `Ans × 3` → `1`.
- Bàn phím PC: bật Caps Lock, gõ `c` không kèm `Shift` vẫn là biến `C`.
- Phạm vi: `1×10⁻⁹⁹ ÷ 10` → `0`; `1×10⁹⁹ × 10` → `Math ERROR` (trường hợp về `0` cần kiểm trên máy thật).
- Phương pháp số: đối chiếu đạo hàm, tích phân (cả hàm dốc ở biên) và `SOLVE` với máy thật theo dung sai tương ứng `tol` của phép tính (`SOLVE`: kiểm thêm phần dư `L−R`), không bắt buộc khớp 10 chữ số.
- Dung sai khi đối chiếu (lựa chọn của dự án): phép tính đơn ±1 ở chữ số thứ 10; Distribution khớp 6 chữ số có nghĩa.
- Bỏ ngoặc đóng: `(2+3)×(4−1` → `15`.
- Sai số hằng số: `∫(ln x, 1, e)` hiển thị `1`; `tan(π÷3+π÷6)` và `tan(√2×π÷(2√2))` → `Math ERROR`.
- Sai số hằng số trên đường thập phân (Rad): `ln(e)` hiển thị `1`; `sin(√2×1000π÷√2)` → `0`.
- `÷R` nhiều bước: `10 + 17 ÷R 6` → `12`; `E = 2`, `F = 5`.
- Góc lớn (Deg): `tan(8999999910.00001)` → khoảng `−5729577.951`, không được báo `Math ERROR`; `tan(1÷3×270)` → `Math ERROR`.
- Cơ số âm: `(−32)^0.2` → `−2` (**TBD**).
- Phím PC: `Ctrl+C`, `Ctrl+R` không nhập gì; trong Complex gõ `3+4i` chèn đơn vị ảo, không kích hoạt `M+`.
- Lượng giác (Rad): `sin(π) = 0`; `cos(π÷2) = 0`; `tan(π÷2)` → `Math ERROR`.
- Dấu âm và lũy thừa: `-2² = -4`, `(-2)² = 4`.
- Phép nhân ẩn với hằng số: `6 ÷ 2π` được hiểu là `6 ÷ (2π)`.
- Lỗi: `1 ÷ 0` → `Math ERROR`; trong Base-N, `2147483647 + 1` → `Math ERROR`.
- Table: 46 dòng với `f(x)` hoặc 31 dòng với `f(x), g(x)` → `Range ERROR`.
- Verify: `1 + 1 = 2` → True (`Ans = 1`); `1 > 2` → False (`Ans = 0`).

- Parser: `2^-3 = 1/8` (`0.125`); `2×-3 = -6`; `2^(3^2) = 512`; `2 sin(30) = 1` (Deg); `2(3+4) = 14`.
- Verify: `5 ≤ 6 ≥ 4` → `Syntax ERROR`.
- Ratio: hệ số bằng 0 → `Math ERROR`.
- Ngắt: đang chạy `Σ(x, 1, 1×10⁹)`, bấm `AC` → về màn hình nhập, `Ans` không đổi, worker mới tính được ngay.
- Đa câu lệnh: `Pol(1,1) : 1÷0` → câu 1 ghi `x`, `y`; câu 2 `Math ERROR`.
- `Fix 3`: `Rnd(10÷3)×3 = 9.999`; `10÷3×3 = 10.000`.
- `Sci 0`: `1 ÷ 7` → `1.428571429×10⁻¹` (**TBD**).
- Base-N: `(−2147483647 − 1) ÷ (−1)` và `Neg(−2147483647 − 1)` → `Math ERROR`; `0 xnor 0` ở `HEX` → `FFFFFFFF`.
- `FACT`: `1048576` → `2²⁰`; `1033216` → `2¹⁰×1009`; `1018081` → `(1018081)`; `4104676` → `2²×(1026169)`.
- `÷R`: `6 ÷R 3` → thương 2, dư 0 (**TBD**); `(−5) ÷R 2` → `−2.5`, `E`, `F` không đổi.
- Rời Complex: `Ans = 1+2i`, chuyển sang Calculate → `Ans = 1`.

Test so sánh chuỗi (`Math ERROR`, `True`, `False`) chạy với `Language = English`, hoặc so theo `code`.

### 8.3. Test Case Lấy Từ Hướng Dẫn Casio

| Đầu vào | Kết quả mong đợi |
| :--- | :--- |
| `√2 + √8` | `3√2` |
| `sin⁻¹(0.5)` (Rad) | `π/6` |
| `(-2)^(2/3)` | `1.587401052` |
| `1 ÷ 7`, rồi bấm `S⇔D` liên tiếp (Recurring Dec = On) | `1/7` → `0.(142857)` → `0.1428571429` → `1/7` |
| `0.(3) + 0.(45)` (`MathI/MathO`, Recurring Dec = On, bấm `=`) | `0.(78)` |
| `∫(ln x, 1, e)` | `1` |
| `∫((sin x + cos x)², 0, π)` (Rad) | `π` |
| `∫(1/x², 1, 5, 1×10⁻⁷)` (chỉ `LineI`, vì `MathI` không nhập được `tol`) | `0.8` |
| `d/dx(3x² − 5x + 2, 2)` | `7` |
| `Σ(x+1, 1, 5)` | `20` |
| `Π(x+1, 1, 5)` | `720` |
| `(1+i)⁴ + (1−i)²` | `−4 − 2i` |
| Normal PD: `x=36, σ=2, μ=35` | `0.1760326634` (đối chiếu 6 chữ số có nghĩa) |
| `Pol(√2, √2) + 5` | `7` |

### 8.4. Test Theo Mode
Giá trị dưới đây tính theo toán học; thứ tự và cách hiển thị phải đối chiếu máy thật. Góc ở Deg.

| Mode | Đầu vào | Kết quả mong đợi |
| :--- | :--- | :--- |
| Complex | `Abs(3+4i)` | `5` |
| Base-N (HEX) | `FF and 0F` | `F` |
| Matrix | `A=[[1,2],[3,4]]`, `B=[[5,6],[7,8]]`, `A×B` | `[[19,22],[43,50]]` |
| Matrix | `Det(A)`; `A⁻¹` | `−2`; `[[−2,1],[3/2,−1/2]]` |
| Matrix | nghịch đảo `[[1,2],[2,4]]`; ma trận 2×2 `+` 3×3 | `Math ERROR`; `Dimension ERROR` |
| Vector | `(1,2,3)•(4,5,6)`; `(1,2,3)×(4,5,6)` | `32`; `(−3,6,−3)` |
| Vector | `Angle((1,0),(0,1))`; `UnitV((3,4))`; `UnitV((0,0))` | `90`; `(0.6,0.8)`; `Math ERROR` |
| Statistics 1 biến | `1,2,3,4,5` | `x̄=3`, `Σx=15`, `Σx²=55`, `σx=1.414213562`, `sx=1.58113883`, `Med=3`, `Q1=1.5`, `Q3=4.5` (**TBD**) |
| Hồi quy tuyến tính | `(1,3),(2,5),(3,7)` | `a=1`, `b=2`, `r=1` |
| Hồi quy bậc 2 | `(1,1),(2,4),(3,9)` | `a=0`, `b=0`, `c=1` |
| Distribution | Binomial `N=5, p=0.5, x=2`: PD; CD | `0.3125`; `0.5` |
| Distribution | Poisson `λ=3, x=2`: PD; CD | `0.224042`; `0.423190` (6 chữ số) |
| Distribution | Normal CD `[−1,1]`, `σ=1, μ=0`; Inverse `Area=0.975` | `0.682689`; `1.95996` (6 chữ số) |
| Equation (hệ) | `x+y=3`, `x−y=1` | `x=2`, `y=1` |
| Equation (hệ) | `x+y+z=6`, `2y+5z=−4`, `2x+5y−z=27` | `x=5`, `y=3`, `z=−2` |
| Equation (hệ) | `x+y=1`, `x+y=2`; `x+y=1`, `2x+2y=2` | `No Solution`; `Infinite Solution` |
| Equation (đa thức) | `x²−3x+2=0` | `{1, 2}`; cực tiểu `(1.5, −0.25)` |
| Equation (đa thức) | `x²+1=0`; `x³−6x²+11x−6=0` | `±i`; `{1, 2, 3}` |
| Inequality | `x²−3x+2<0`; `(x−1)²≤0` | `1<x<2`; `x=1` |
| Inequality | `x²+1>0`; `x²+1<0`; `x³−x≥0` | `All Real Numbers`; `No Solution`; `−1≤x≤0`, `1≤x` |
| Table | `f(x)=x²`, `1` đến `5`, bước `1` | `1, 4, 9, 16, 25` |
| Ratio | `1:2=X:10`; `3:4=6:X` | `5`; `8` |

### 8.5. Bộ Test Nghiệm Thu (tối thiểu 200 ca)
Lưu ở `tests/cases/*.json`, mỗi ca có: mã, mode, cài đặt, chuỗi phím, kết quả mong đợi, dung sai, nguồn (hướng dẫn / toán học / máy thật), trạng thái đối chiếu. Các ca ở 8.2–8.4 được nhập vào đây trước.

| Nhóm | Số ca tối thiểu |
| :--- | :---: |
| Soạn thảo & parser | 40 |
| Số học & dạng chính xác | 35 |
| Hàm & miền đầu vào | 35 |
| Định dạng | 20 |
| Bộ nhớ, trạng thái, lỗi | 15 |
| Phương pháp số | 15 |
| Base-N; Complex | 10; 10 |
| Matrix; Vector | 8; 8 |
| Statistics; Distribution | 10; 8 |
| Equation & Inequality | 12 |
| Table, Verify, Ratio | 8 |
| **Tổng** | **234** |

---

## 9. Tiêu Chí Nghiệm Thu
- **Chức năng:** các mode trong phạm vi chạy đúng đặc tả và bộ test; nhập/sửa/xóa ổn định; bộ nhớ, cài đặt, lỗi đúng.
- **Giao diện:** đúng bố cục và thông số ở 3.7 (sai lệch không quá 2 đơn vị thiết kế); ký hiệu toán và con trỏ đúng; không lỗi nghiêm trọng ở các kích thước màn hình mục tiêu.
- **Mức lỗi:** **S1** = kết quả sai, mất dữ liệu, treo hoặc sập; **S2** = chức năng công bố không dùng được (phím không bấm được, không đọc được kết quả); **S3** = lỗi hiển thị hoặc tiện ích có cách tránh. Phát hành khi không còn S1, S2 đã biết; S3 ghi trong ghi chú phát hành.
- **Kích thước màn hình mục tiêu** (px CSS): `320×568`, `360×800`, `390×844`, `768×1024`, `1366×768`, `1920×1080`. Không mất phím, không cuộn ngang; vùng chạm phím từ 38 px trở lên. Ở `320×568` toàn màn hình (PWA đã cài, không tính safe-area) ô phím khoảng `38,7 px`, không cần cuộn; khi chiều cao khả dụng thấp hơn khoảng `558 px` (ví dụ chạy trong tab) thì được phép cuộn dọc.
- **Kỹ thuật:** có test tự động và hồi quy; đủ bộ test 8.5; có tài liệu cài đặt, sử dụng, build, phát hành.
- **Đối chiếu:** chức năng được công bố là "mô phỏng chính xác" phải có bằng chứng; mục chưa kiểm chứng ghi rõ, không tính là hoàn thành.

---

## 10. Việc Cần Kiểm Chứng & Quyết Định Kiến Trúc

### 10.1. Checklist Trên Máy Thật (TBD)

**Phím, giao diện, trạng thái**
- [ ] Nhãn phụ của `√□`; vị trí `Σ`, `Π`, `÷R`; `x`, `y`, `z`, `log`; toàn bộ tổ hợp trong `keymap.ts` (2.5, 3.3).
- [ ] Màu nhãn, tỉ lệ màn hình, hình dạng con trỏ; màn hình khi đang tính; icon `MathI`, chỉ báo `RECALL` (3.2).
- [ ] Hành vi `SHIFT`/`ALPHA`; phím bấm trong lúc đang tính (2.3).
- [ ] Điều hướng và `DEL` trong từng mẫu; `UNDO` ở `LineI`; giới hạn byte và số byte từng node (2.5).
- [ ] Số hàng hiển thị và cách cuộn ở `MENU`; cây `OPTN` các mode còn lại (3.6).
- [ ] Có mục `SETUP` MultiLine Font không (hướng dẫn fx-580VN X không liệt kê).
- [ ] Ngôn ngữ mặc định trên máy bán tại Việt Nam; chuỗi lỗi và kết quả tiếng Việt.
- [ ] `RESET → Memory` xóa những gì.

**Tính toán và định dạng**
- [ ] Giá trị lượng giác chính xác và ngưỡng coi là bội của 15° (`sin(π)`, `tan(π÷2)`); khi nào `∫` hiển thị dạng `π` (2.4).
- [ ] Phần dư do `e`, `π` 15 chữ số: ghi kết quả `ln(e) − 1` và `∫(ln x, 1, e) − 1` trên máy, so với simulator (2.4).
- [ ] Giới hạn trên của phạm vi giữa `9.999999999×10⁹⁹` và `10¹⁰⁰` (4.1).
- [ ] Cách đếm chồng; tự chèn ngoặc với chuỗi nhân dài; trường hợp gây `Argument ERROR`; chọn `A/B/C` trong `MENU`; `Ans` không nguyên khi vào Base-N; những gì còn lại sau khi tắt máy.
- [ ] Nhập số âm ở Base-N; căn lồng căn; `UNDO` với ngoặc tự chèn.
- [ ] `Ans` và `STO` sau `÷R`; kiểu làm tròn; tứ phân vị; `▲`/`▼` khi đang soạn; `Ran#`.
- [ ] Ngưỡng dạng `√`; tràn dưới; `GCD(0,0)`, `LCM(0,n)`, `Pol(0,0)`, `Pol(−1,0)` (4.1, 4.7).
- [ ] `÷R` với thương 0, dư 0; quy tắc `FACT`.
- [ ] Chu kỳ tuần hoàn dài (`1/97`); dạng tuần hoàn với `d/c`; `Sci 0`; dải Engineer Symbol; Digit Separator (4.2).
- [ ] Nhập dấu âm ở `DEC`; `Neg(80000000)`; cuộn `BIN` 32 bit (4.3).
- [ ] Vị trí con trỏ khi lỗi không có `nodeId` (4.4).
- [ ] Thông báo khi `tol ≤ 0` hoặc `< 10⁻¹⁴`, khi `Σ`/`Π` sai cận; `SOLVE` có ghi nghiệm vào biến không (4.6).

**Bộ nhớ và các mode**
- [ ] `STO` từ màn hình kết quả có đổi `PreAns` không.
- [ ] `MatA–D`, `VctA–D`, `MatAns`, `VctAns` có được giữ khi đổi mode, tắt máy không (4.5).
- [ ] `M+` trong Complex lưu số phức hay số thực; rời Complex có xóa phần ảo của `M`, `A–F` không.
- [ ] Căn/lũy thừa của số phức; `√` số âm trong Complex.
- [ ] `×` hai vector 2D; cách tính tứ phân vị.
- [ ] Distribution: `Area` = 0 hoặc 1; `N`, `x`, `λ` ngoài giả định; `x > N`.
- [ ] `Table`: `Step = 0` hoặc sai chiều; đổi `f(x)` ↔ `f(x),g(x)`.
- [ ] Equation/Inequality khi `a = 0`; cách hiển thị nghiệm điểm cô lập.
- [ ] Verify: trộn `=` với `<`/`≤`; sai số so sánh.

### 10.2. Quyết Định Kiến Trúc
| Mã | Nội dung |
| :--- | :--- |
| D-01 | Đã chốt: giới hạn dạng chính xác ở 2.4 |
| D-02 | Đã chốt: chuẩn hóa căn và `π` ở 2.4 |
| D-03 | Đã chốt: giá trị mặc định ở 4.6; thời gian tối đa theo `MAX_EVAL_TIME_MS`; chỉnh lại sau khi đo |
| D-04 | Đã chốt: PWA, trình duyệt tối thiểu ở Mục 1 |
| D-05 | Đã chốt: sao lưu bản hỏng, về mặc định, báo người dùng (4.5) |

---

## 11. Nguồn Đối Chiếu
- Hướng dẫn sử dụng fx-580VN X (Casio): https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/
- Bản PDF đầy đủ: https://www.casio.com/content/dam/casio/global/support/manuals/calculators/pdf/004-vi/f/fx-580VNX_VI.pdf
- Thứ tự ưu tiên: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/technical_informatoin/sequence.html
- Lỗi: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/technical_informatoin/errors/
- Miền tính toán: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/technical_informatoin/calculation_ranges/
- Giới hạn chồng: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/technical_informatoin/stacks/
- Tỉ lệ: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/using_calculation_modes/ratio_calculations/
- Tích phân: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/function_calculations/integration_calculations/
- Đạo hàm: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/function_calculations/differential_calculations
- SOLVE: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/function_calculations/using_solve/
- Chỉ báo màn hình: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/before_using_calculator/getting_started/
- Phép tính số dư: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/basic_calculations/remainder_calculations.html
- Số thập phân tuần hoàn: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/basic_calculations/decimal_calculations/recurring_decimal.html
- Lịch sử: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/basic_calculations/calculation_history/
- Miền đầu vào hàm: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/technical_informatoin/calculation_ranges/function_calculation.html
- Hằng số: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/function_calculations/scientific_constants.html
- Đổi đơn vị: https://support.casio.com/global/vi/fx/manual/fx-580VNX_VI/function_calculations/metric_conversion.html

---

## 12. Phụ Lục A: Hằng Số `CONST` (47)

Theo hướng dẫn fx-580VN X (CODATA 2014). Ghi dạng `ký hiệu = giá trị`.

| Nhóm | Hằng số |
| :--- | :--- |
| Universal (9) | `h` = 6.626070040×10⁻³⁴; `ħ` = 1.054571800×10⁻³⁴; `c0` = 299792458; `ε0` = 8.854187817×10⁻¹²; `μ0` = 1.2566370614×10⁻⁶; `Z0` = 376.730313461; `G` = 6.67408×10⁻¹¹; `lP` = 1.616229×10⁻³⁵; `tP` = 5.39116×10⁻⁴⁴ |
| Electromagnetic (7) | `μN` = 5.050783699×10⁻²⁷; `μB` = 9.274009994×10⁻²⁴; `e` = 1.6021766208×10⁻¹⁹; `Φ0` = 2.067833831×10⁻¹⁵; `G0` = 7.7480917310×10⁻⁵; `KJ` = 483597.8525×10⁹; `RK` = 25812.8074555 |
| Atomic&Nuclear (17) | `mp` = 1.672621898×10⁻²⁷; `mn` = 1.674927471×10⁻²⁷; `me` = 9.10938356×10⁻³¹; `mμ` = 1.883531594×10⁻²⁸; `a0` = 0.52917721067×10⁻¹⁰; `α` = 7.2973525664×10⁻³; `re` = 2.8179403227×10⁻¹⁵; `λc` = 2.4263102367×10⁻¹²; `γp` = 2.675221900×10⁸; `λcp` = 1.32140985396×10⁻¹⁵; `λcn` = 1.31959090481×10⁻¹⁵; `R∞` = 10973731.568508; `μp` = 1.4106067873×10⁻²⁶; `μe` = −928.4764620×10⁻²⁶; `μn` = −0.96623650×10⁻²⁶; `μμ` = −4.49044826×10⁻²⁶; `mτ` = 3.16747×10⁻²⁷ |
| Physico-Chem (9) | `u` = 1.660539040×10⁻²⁷; `F` = 96485.33289; `NA` = 6.022140857×10²³; `k` = 1.38064852×10⁻²³; `Vm` = 22.710947×10⁻³; `R` = 8.3144598; `c1` = 3.741771790×10⁻¹⁶; `c2` = 1.43877736×10⁻²; `σ` = 5.670367×10⁻⁸ |
| Adopted Values (4) | `g` = 9.80665; `atm` = 101325; `RK-90` = 25812.807; `KJ-90` = 483597.9×10⁹ |
| Other (1) | `t` = 273.15 |

## 13. Phụ Lục B: Lệnh Đổi Đơn Vị `CONV` (40)

Theo hướng dẫn fx-580VN X (NIST SP 811, 2008). Mỗi dòng cho hệ số của cả hai chiều; dùng đúng giá trị in, không tính nghịch đảo lại.

| Nhóm | Chiều thuận | Chiều nghịch |
| :--- | :--- | :--- |
| Length | 1 in = 2.54 cm | 1 cm = 50/127 in |
| Length | 1 ft = 0.3048 m | 1 m = 1250/381 ft |
| Length | 1 yd = 0.9144 m | 1 m = 1250/1143 yd |
| Length | 1 mile = 1.609344 km | 1 km = 0.6213711922 mile |
| Length | 1 n mile = 1852 m | 1 m = 1/1852 n mile |
| Length | 1 pc = 3.085678×10¹³ km | 1 km = 3.24077885×10⁻¹⁴ pc |
| Area | 1 acre = 4046.856 m² | 1 m² = 0.0002471054073 acre |
| Volume | 1 gal(US) = 3.785412 L | 1 L = 0.26417203373 gal(US) |
| Volume | 1 gal(UK) = 4.54609 L | 1 L = 0.2199692483 gal(UK) |
| Mass | 1 oz = 28.34952 g | 1 g = 0.03527396584 oz |
| Mass | 1 lb = 0.4535924 kg | 1 kg = 2.204622476 lb |
| Velocity | 1 km/h = 0.2777777778 m/s | 1 m/s = 3.6 km/h |
| Pressure | 1 atm = 101325 Pa | 1 Pa = 9.869232667×10⁻⁶ atm |
| Pressure | 1 mmHg = 133.3224 Pa | 1 Pa = 0.00750061505 mmHg |
| Pressure | 1 kgf/cm² = 98066.5 Pa | 1 Pa = 1.019716213×10⁻⁵ kgf/cm² |
| Pressure | 1 lbf/in² = 6.894757 kPa | 1 kPa = 0.1450377439 lbf/in² |
| Energy | 1 kgf·m = 9.80665 J | 1 J = 0.1019716213 kgf·m |
| Energy | 1 J = 0.2389029576 cal (15 °C) | 1 cal = 4.1858 J |
| Power | 1 hp = 0.7457 kW | 1 kW = 1.341021859 hp |
| Temperature | °F → °C: `(x − 32) × 5/9` | °C → °F: `x × 9/5 + 32` |
