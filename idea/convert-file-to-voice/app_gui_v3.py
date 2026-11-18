import os
import re
import asyncio
import threading
import tkinter as tk
from tkinter import ttk, filedialog, messagebox, scrolledtext
import edge_tts
import pypdf

VOICE_OPTIONS = {
    "Ava | Nữ | US (Đa ngữ Anh - Việt mượt)": "en-US-AvaMultilingualNeural",
    "Andrew | Nam | US (Đa ngữ Anh - Việt mượt)": "en-US-AndrewMultilingualNeural",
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
        self.root.geometry("680x710")
        self.root.minsize(620, 620)

        self.setup_ui()

    def setup_ui(self):
        style = ttk.Style()
        style.theme_use("clam")
        
        # Style cho thanh tiến trình màu xanh nổi bật
        style.configure("Custom.Horizontal.TProgressbar", foreground='#28a745', background='#28a745', thickness=20)

        padding_opts = {'padx': 10, 'pady': 5}

        # --- 1. Nguồn dữ liệu ---
        source_frame = ttk.LabelFrame(self.root, text=" 1. Nguồn dữ liệu (Source) ")
        source_frame.pack(fill="x", **padding_opts)

        self.source_path_var = tk.StringVar()
        self.entry_source = ttk.Entry(source_frame, textvariable=self.source_path_var, width=50)
        self.entry_source.grid(row=0, column=0, columnspan=2, padx=5, pady=5, sticky="ew")

        self.btn_file = ttk.Button(source_frame, text="Chọn File (.md, .pdf)", command=self.browse_file)
        self.btn_file.grid(row=0, column=2, padx=5, pady=5)

        self.btn_folder = ttk.Button(source_frame, text="Chọn Thư Mục", command=self.browse_source_folder)
        self.btn_folder.grid(row=0, column=3, padx=5, pady=5)
        source_frame.columnconfigure(0, weight=1)

        # --- 2. Thư mục Output ---
        output_frame = ttk.LabelFrame(self.root, text=" 2. Thư mục lưu Audio (Output) ")
        output_frame.pack(fill="x", **padding_opts)

        self.output_path_var = tk.StringVar(value=os.path.abspath("./Audio_Output"))
        self.entry_output = ttk.Entry(output_frame, textvariable=self.output_path_var, width=50)
        self.entry_output.grid(row=0, column=0, padx=5, pady=5, sticky="ew")

        self.btn_out = ttk.Button(output_frame, text="Thay đổi Thư mục", command=self.browse_output_folder)
        self.btn_out.grid(row=0, column=1, padx=5, pady=5)
        output_frame.columnconfigure(0, weight=1)

        # --- 3. Giọng đọc ---
        voice_frame = ttk.LabelFrame(self.root, text=" 3. Chọn giọng đọc (Voice) ")
        voice_frame.pack(fill="x", **padding_opts)

        self.voice_var = tk.StringVar(value=list(VOICE_OPTIONS.keys())[0])
        self.voice_combo = ttk.Combobox(voice_frame, textvariable=self.voice_var, values=list(VOICE_OPTIONS.keys()), state="readonly", width=50)
        self.voice_combo.pack(fill="x", padx=10, pady=8)

        # --- 4. Nút bấm Chạy ---
        self.btn_run = ttk.Button(self.root, text="▶ BẮT ĐẦU CHUYỂN ĐỔI", command=self.start_processing)
        self.btn_run.pack(pady=8)

        # --- 5. Bảng Log tiến trình ---
        log_frame = ttk.LabelFrame(self.root, text=" Nhật ký xử lý (Log) ")
        log_frame.pack(fill="both", expand=True, **padding_opts)

        self.log_text = scrolledtext.ScrolledText(log_frame, wrap=tk.WORD, height=10, state="disabled", font=("Consolas", 9))
        self.log_text.pack(fill="both", expand=True, padx=5, pady=5)

        # --- 6. Thanh tiến trình ---
        progress_frame = ttk.Frame(self.root)
        progress_frame.pack(fill="x", padx=10, pady=(0, 10))

        self.progress_label = ttk.Label(progress_frame, text="Sẵn sàng...", font=("Arial", 9, "bold"))
        self.progress_label.pack(anchor="w", pady=(0, 4))

        self.progress_bar = ttk.Progressbar(
            progress_frame, 
            orient="horizontal", 
            mode="determinate", 
            style="Custom.Horizontal.TProgressbar",
            maximum=100
        )
        self.progress_bar.pack(fill="x")

    def toggle_inputs(self, enabled: bool):
        state = "normal" if enabled else "disabled"
        combo_state = "readonly" if enabled else "disabled"

        self.entry_source.config(state=state)
        self.btn_file.config(state=state)
        self.btn_folder.config(state=state)
        self.entry_output.config(state=state)
        self.btn_out.config(state=state)
        self.voice_combo.config(state=combo_state)
        self.btn_run.config(state=state)

    def log(self, message):
        self.log_text.config(state="normal")
        self.log_text.insert(tk.END, message + "\n")
        self.log_text.see(tk.END)
        self.log_text.config(state="disabled")

    def update_progress(self, percent, text_info):
        self.progress_bar["value"] = min(percent, 100)
        self.progress_label.config(text=text_info)
        self.root.update_idletasks()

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

        file_list = []
        if os.path.isfile(source):
            if source.endswith((".md", ".txt", ".pdf")):
                file_list.append(source)
        elif os.path.isdir(source):
            for root_dir, _, files in os.walk(source):
                for file in sorted(files):
                    if file.endswith((".md", ".txt", ".pdf")):
                        file_list.append(os.path.join(root_dir, file))

        if not file_list:
            messagebox.showwarning("Cảnh báo", "Không tìm thấy file .md, .txt hoặc .pdf nào trong nguồn đã chọn!")
            return

        self.toggle_inputs(False)
        self.update_progress(0, f"Bắt đầu xử lý {len(file_list)} files...")
        self.log("=" * 50)
        self.log(f"Bắt đầu tác vụ với {len(file_list)} files | Giọng: {voice_key}")

        threading.Thread(target=self.run_async_loop, args=(file_list, output, voice_id), daemon=True).start()

    def run_async_loop(self, file_list, output, voice_id):
        asyncio.run(self.process_files(file_list, output, voice_id))
        self.root.after(0, lambda: self.toggle_inputs(True))
        self.root.after(0, lambda: self.update_progress(100, "Hoàn tất 100%!"))
        self.root.after(0, lambda: messagebox.showinfo("Hoàn tất", f"Đã chuyển đổi xong {len(file_list)} tài liệu!"))

    async def process_files(self, file_list, output, voice_id):
        os.makedirs(output, exist_ok=True)
        total_files = len(file_list)

        for file_idx, full_path in enumerate(file_list, start=1):
            await self.convert_file(full_path, output, voice_id, file_idx, total_files)

    async def convert_file(self, file_path, output_dir, voice_id, file_idx, total_files):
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
            percent = int((file_idx / total_files) * 100)
            self.root.after(0, self.update_progress, percent, f"Bỏ qua file rỗng ({file_idx}/{total_files})")
            return

        try:
            chunks = self.split_chunks(content, max_chars=400)
            total_chunks = len(chunks)

            if os.path.exists(out_audio):
                os.remove(out_audio)

            with open(out_audio, "wb") as f_out:
                for chunk_idx, chunk in enumerate(chunks, start=1):
                    # Tiến độ cơ sở của đoạn hiện tại
                    base_progress = ((chunk_idx - 1) / total_chunks)

                    tts = edge_tts.Communicate(text=chunk, voice=voice_id)
                    packet_count = 0

                    async for chunk_data in tts.stream():
                        if chunk_data["type"] == "audio":
                            f_out.write(chunk_data["data"])
                            packet_count += 1

                            # Tự động nhích nhẹ thanh tiến trình theo từng gói byte âm thanh nhận về
                            fraction_in_chunk = min(packet_count / 15.0, 0.85)
                            current_work = (chunk_idx - 1) + fraction_in_chunk
                            
                            if total_files == 1:
                                current_pct = int((current_work / total_chunks) * 100)
                                status_txt = f"Đang tải audio đoạn {chunk_idx}/{total_chunks}... ({current_pct}%)"
                            else:
                                file_work = (file_idx - 1) + (current_work / total_chunks)
                                current_pct = int((file_work / total_files) * 100)
                                status_txt = f"File {file_idx}/{total_files} | Đoạn {chunk_idx}/{total_chunks} ({current_pct}%)"

                            self.root.after(0, self.update_progress, current_pct, status_txt)

                    # Hoàn thành trọn vẹn chunk này
                    if total_files == 1:
                        done_pct = int((chunk_idx / total_chunks) * 100)
                        self.root.after(0, self.update_progress, done_pct, f"Đã xong đoạn {chunk_idx}/{total_chunks} ({done_pct}%)")
                    else:
                        done_work = (file_idx - 1) + (chunk_idx / total_chunks)
                        done_pct = int((done_work / total_files) * 100)
                        self.root.after(0, self.update_progress, done_pct, f"File {file_idx}/{total_files} ({done_pct}%)")

                    await asyncio.sleep(0.1)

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

    def split_chunks(self, text, max_chars=400):
        """Cắt thông minh theo dấu ngắt câu để file ngắn cũng chia được thành nhiều nấc tiến trình"""
        sentences = re.split(r'(?<=[.!?\n])\s+', text)
        chunks = []
        current_chunk = ""

        for s in sentences:
            if not s.strip():
                continue
            if len(current_chunk) + len(s) < max_chars:
                current_chunk += s + " "
            else:
                if current_chunk.strip():
                    chunks.append(current_chunk.strip())
                current_chunk = s + " "

        if current_chunk.strip():
            chunks.append(current_chunk.strip())

        return chunks if chunks else [text]

if __name__ == "__main__":
    root = tk.Tk()
    app = TextToVoiceApp(root)
    root.mainloop()