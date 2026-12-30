import './App.css';

function App() {
  return (
    <main className="project-page">
      <section className="project-card" aria-labelledby="project-title">
        <p className="project-status">Dự án đang phát triển</p>
        <h1 id="project-title">FX-580VN X Simulator</h1>
        <p className="project-description">
          Đây là dự án mô phỏng độc lập, hiện mới ở giai đoạn khởi tạo khung ứng
          dụng. Các chức năng máy tính chưa được triển khai.
        </p>
        <p className="project-note" role="status">
          Tiếp theo: kiểm chứng yêu cầu và thử nghiệm kiến trúc nền tảng.
        </p>
      </section>
    </main>
  );
}

export default App;
