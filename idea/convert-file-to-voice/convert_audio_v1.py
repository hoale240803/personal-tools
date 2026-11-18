import os
import re
import asyncio
import edge_tts

# Bạn có thể điền đường dẫn của 1 FILE CỤ THỂ hoặc 1 THƯ MỤC đều được:
TARGET_PATH = "D:/Workspace/brain-note/Real Estate/CE Shop/Resources/Section 2 Michigan License Law and Rules/Unit 1 Duties and Powers of the Department and the Board/Lessons/Lesson 1 Michigan Department of Licensing and Regulatory Affairs 1.md"

OUTPUT_DIR = "./Audio_Output"
VOICE = "en-US-AndrewMultilingualNeural"

def clean_markdown(text):
    text = re.sub(r'#+\s', '', text)
    text = re.sub(r'[*_~`]', '', text)
    text = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', text)
    text = re.sub(r'<[^>]+>', '', text)
    text = re.sub(r'[^\w\s\.,\?!:;\'"\-\(\)]', ' ', text)
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def split_text_into_chunks(text, max_chars=2500):
    paragraphs = text.split('\n')
    chunks = []
    current_chunk = ""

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

async def text_to_speech(text, output_file):
    chunks = split_text_into_chunks(text)
    if not chunks:
        return

    if os.path.exists(output_file):
        os.remove(output_file)

    with open(output_file, "wb") as f_out:
        for chunk in chunks:
            tts = edge_tts.Communicate(text=chunk, voice=VOICE)
            async for chunk_data in tts.stream():
                if chunk_data["type"] == "audio":
                    f_out.write(chunk_data["data"])
            await asyncio.sleep(0.5)

async def convert_single_file(file_path):
    """Xử lý chuyển đổi cho đúng 1 file"""
    file_base_name = os.path.splitext(os.path.basename(file_path))[0]
    output_audio_path = os.path.join(OUTPUT_DIR, f"{file_base_name}.mp3")

    print(f"-> Bắt đầu xử lý: {file_base_name}")
    with open(file_path, "r", encoding="utf-8") as f:
        content = clean_markdown(f.read())

    if not content:
        print(f"File rỗng, bỏ qua: {file_path}")
        return

    try:
        await text_to_speech(content, output_audio_path)
        print(f" Thành công! Audio đã lưu tại: {output_audio_path}")
    except Exception as e:
        print(f" Thất bại: {e}")

async def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    if not os.path.exists(TARGET_PATH):
        print(f" Không tìm thấy đường dẫn: {TARGET_PATH}")
        return

    # Nếu TARGET_PATH là 1 file cụ thể
    if os.path.isfile(TARGET_PATH):
        if TARGET_PATH.endswith((".md", ".txt")):
            await convert_single_file(TARGET_PATH)
        else:
            print("Định dạng file không được hỗ trợ (chỉ nhận .md hoặc .txt)")

    # Nếu TARGET_PATH là thư mục chứa nhiều file
    elif os.path.isdir(TARGET_PATH):
        print(f"Đang quét thư mục: {TARGET_PATH}")
        for root, _, files in os.walk(TARGET_PATH):
            for file in sorted(files):
                if file.endswith((".md", ".txt")):
                    full_path = os.path.join(root, file)
                    await convert_single_file(full_path)

if __name__ == "__main__":
    asyncio.run(main())