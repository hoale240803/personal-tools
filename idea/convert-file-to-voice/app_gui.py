import os
import re
import asyncio
import threading
import tkinter as tk
from tkinter import ttk, filedialog, messagebox, scrolledtext
import edge_tts
import pypdf

# Danh mục giọng đọc thân thiện (Tên hiển thị -> Tên mã edge-tts)
VOICE_OPTIONS = {
    "Andrew | Nam | US (Đa ngữ Anh - Việt mượt)": "en-US-AndrewMultilingualNeural",
    "Ava | Nữ | US (Đa ngữ Anh - Việt mượt)": "en-US-AvaMultilingualNeural",
    "Guy | Nam | US (Chuẩn giọng Anh - Mỹ tự nhiên)": "en-US-GuyNeural",
    "Jenny | Nữ | US (Chuẩn giọng Anh - Mỹ truyền cảm)": "en-US-JennyNeural",
    "Aria | Nữ | US (Giọng đọc tin tức/chuyên nghiệp)": "en-US-AriaNeural",
    "Christopher | Nam | US (Giọng trầm ấm)": "en-US-ChristopherNeural",
    "Hoài My | Nữ | Việt Nam": "vi-VN-HoaiMyNeural",
    "Nam Minh | Nam | Việt Nam": "vi-VN-NamMinhNeural",
}

class TextToVoiceApp:
    def __init__(self, root):
        self.root = root
        self.root.title("Text to Audio Converter (Edge-TTS)")
        self.root.geometry("680x620")
        self.root.minsize(600, 550)

        self.setup_ui()

    def setup_ui(self):
        style = ttk.Style()
        style.theme_use("clam")

        padding_opts = {'padx': 10, 'pady': 5}

        # --- 1. Chọn nguồn (File / Folder) ---
        source_frame = ttk.LabelFrame(self.root, text=" 1. Nguồn dữ liệu (Source) ")
        source_frame.pack(fill="x", **padding_opts)

        self.source_path_var = tk.StringVar()
        ttk.Entry(source_frame, textvariable=self.source_path_var, width=50).grid(row=0, column=0, columnspan=2, padx=5, pady=5, sticky="ew")

        btn_file = ttk.Button(source_frame, text="Chọn File (.md, .pdf)", command=self.browse_file)
        btn_file.grid(row=0, column=2, padx=5, pady=5)

        btn_folder = ttk.Button(source_frame, text="Chọn Thư Mục", command=self.browse_source_folder)
        btn_folder.grid(row=0, column=3, padx=5, pady=5)
        source_frame.columnconfigure(0, weight=1)

        # --- 2. Thư mục lưu kết quả (Output) ---
        output_frame = ttk.LabelFrame(self.root, text=" 2. Thư mục lưu Audio (Output) ")
        output_frame.pack(fill="x", **padding_opts)

        self.output_path_var = tk.StringVar(value=os.path.abspath("./Audio_Output"))
        ttk.Entry(output_frame, textvariable=self.output_path_var, width=50).grid(row=0, column=0, padx=5, pady=5, sticky="ew")

        btn_out = ttk.Button(output_frame, text="Thay đổi Thư mục", command=self.browse_output_folder)
        btn_out.grid(row=0, column=1, padx=5, pady=5)
        output_frame.columnconfigure(0, weight=1)

        # --- 3. Tùy chọn giọng đọc ---
        voice_frame = ttk.LabelFrame(self.root, text=" 3. Chọn giọng đọc (Voice) ")
        voice_frame.pack(fill="x", **padding_opts)

        self.voice_var = tk.StringVar(value=list(VOICE_OPTIONS.keys())[0])
        self.voice_combo = ttk.Combobox(voice_frame, textvariable=self.voice_var, values=list(VOICE_OPTIONS.keys()), state="readonly", width=50)
        self.voice_combo.pack(fill="x", padx=10, pady=8)

        # --- 4. Nút bấm Chạy ---
        self.btn_run = ttk.Button(self.root, text="▶ BẮT ĐẦU CHUYỂN ĐỔI", command=self.start_processing)
        self.btn_run.pack(pady=10)

        # --- 5. Bảng Log tiến trình ---
        log_frame = ttk.LabelFrame(self.root, text=" Nhật ký xử lý (Log) ")
        log_frame.pack(fill="both", expand=True, **padding_opts)

        self.log_text = scrolledtext.ScrolledText(log_frame, wrap=tk.WORD, height=12, state="disabled", font=("Consolas", 9))
        self.log_text.pack(fill="both", expand=True, padx=5, pady=5)

    def log(self, message):
        """In log an toàn trên luồng UI"""
        self.log_text.config(state="normal")
        self.log_text.insert(tk.END, message + "\n")
        self.log_text.see(tk.END)
        self.log_text.config(state="disabled")

    def browse_file(self):
        f = filedialog.askopenfilename(filetypes=[("Text & Document files", "*.md *.txt *.pdf")])
        if f:
            self.source_path_var.set(f)

    def browse_source_folder(self):
        d = filedialog.askdirectory()
        if d:
            self.source_path_var.set(d)

    def browse_output_folder(self):
        d = filedialog.askdirectory()
        if d:
            self.output_path_var.set(d)

    def start_processing(self):
        source = self.source_path_var.get().strip()
        output = self.output_path_var.get().strip()
        voice_key = self.voice_var.get()
        voice_id = VOICE_OPTIONS.get(voice_key)

        if not source or not os.path.exists(source):
            messagebox.showerror("Lỗi", "Vui lòng chọn đường dẫn File hoặc Thư mục nguồn hợp lệ!")
            return

        if not output:
            messagebox.showerror("Lỗi", "Vui lòng chọn thư mục lưu Audio!")
            return

        self.btn_run.config(state="disabled")
        self.log("=" * 50)
        self.log(f"Bắt đầu tác vụ với giọng: {voice_key}")
        
        # Chạy tác vụ trên Background Thread để không làm đơ UI
        threading.Thread(target=self.run_async_loop, args=(source, output, voice_id), daemon=True).start()

    def run_async_loop(self, source, output, voice_id):
        asyncio.run(self.process_files(source, output, voice_id))
        self.root.after(0, lambda: self.btn_run.config(state="normal"))
        self.root.after(0, lambda: messagebox.showinfo("Hoàn tất", "Đã chuyển đổi hoàn tất toàn bộ tài liệu!"))

    async def process_files(self, source, output, voice_id):
        os.makedirs(output, exist_ok=True)

        if os.path.isfile(source):
            await self.convert_file(source, output, voice_id)
        elif os.path.isdir(source):
            for root_dir, _, files in os.walk(source):
                for file in sorted(files):
                    if file.endswith((".md", ".txt", ".pdf")):
                        full_path = os.path.join(root_dir, file)
                        await self.convert_file(full_path, output, voice_id)

    async def convert_file(self, file_path, output_dir, voice_id):
        base_name = os.path.splitext(os.path.basename(file_path))[0]
        out_audio = os.path.join(output_dir, f"{base_name}.mp3")

        self.log(f"-> Đang đọc: {os.path.basename(file_path)}")

        content = ""
        if file_path.endswith((".md", ".txt")):
            with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
                content = self.clean_markdown(f.read())
        elif file_path.endswith(".pdf"):
            content = self.extract_pdf(file_path)

        if not content:
            self.log(f"   [Bỏ qua] File rỗng hoặc không có text: {base_name}")
            return

        try:
            chunks = self.split_chunks(content)
            if os.path.exists(out_audio):
                os.remove(out_audio)

            with open(out_audio, "wb") as f_out:
                for chunk in chunks:
                    tts = edge_tts.Communicate(text=chunk, voice=voice_id)
                    async for chunk_data in tts.stream():
                        if chunk_data["type"] == "audio":
                            f_out.write(chunk_data["data"])
                    await asyncio.sleep(0.3)

            self.log(f"   [Thành công] Tạo audio: {base_name}.mp3")
        except Exception as e:
            self.log(f"   [Lỗi] Không thể tạo audio cho {base_name}: {e}")

    def clean_markdown(self, text):
        text = re.sub(r'#+\s', '', text)
        text = re.sub(r'[*_~`]', '', text)
        text = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', text)
        text = re.sub(r'<[^>]+>', '', text)
        text = re.sub(r'[^\w\s\.,\?!:;\'"\-\(\)]', ' ', text)
        text = re.sub(r'\s+', ' ', text)
        return text.strip()

    def extract_pdf(self, pdf_path):
        content = []
        try:
            reader = pypdf.PdfReader(pdf_path)
            for page in reader.pages:
                text = page.extract_text()
                if text:
                    content.append(text)
        except Exception as e:
            self.log(f"   [Lỗi PDF] {e}")
        return self.clean_markdown("\n".join(content))

    def split_chunks(self, text, max_chars=2500):
        paragraphs = text.split('\n')
        chunks, current_chunk = [], ""
        for para in paragraphs:
            if len(current_chunk) + len(para) < max_chars:
                current_chunk += para + "\n"
            else:
                if current_chunk.strip():
                    chunks.append(current_chunk.strip())
                current_chunk = para + "\n"
        if current_chunk.strip():
            chunks.append(current_chunk.strip())
        return chunks

if __name__ == "__main__":
    root = tk.Tk()
    app = TextToVoiceApp(root)
    root.mainloop()