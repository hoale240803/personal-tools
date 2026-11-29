flowchart TD
    subgraph OUTSIDE["BÊN NGOÀI (Khi đang đi đường / ở tiệm khác)"]
        ClientMobile["📱 Điện thoại (4G / 5G / Wi-Fi ngoài)<br>• Custom App / Web UI<br>• Cài Tailscale Client"]
    end

    subgraph ENCRYPTED_TUNNEL["ĐƯỜNG HẦM MÃ HÓA (WireGuard / Tailscale)"]
        Tunnel["🔒 VPN Mesh Tunnel (End-to-End Encryption)<br>Không mở Port Router (No Port Forwarding)"]
    end

    subgraph LOCAL_NETWORK["MẠNG NỘI BỘ (Nhà hoặc Tiệm Nails)"]
        Router["🌐 Wi-Fi Router / Firewall"]

        subgraph SECURE_VLAN["VLAN An toàn (Máy tính / Dữ liệu)"]
            MainPC["💻 Máy tính làm việc / POS / NAS"]
        end

        subgraph IOT_VLAN["VLAN Cách ly cho IoT (Guest / IoT Wi-Fi)"]
            ESP_Hub["🧠 ESP32 Controller (Chạy nguồn 5V)<br>• Web Server nội bộ (Port 80/8080)<br>• Node Tailscale / VPN Client"]
            SmartPlug["🔌 Smart Plug (Kasa / Sonoff - Chuẩn UL)"]
            FanReceiver["⚡ Wi-Fi Receiver ốp trần quạt"]
            SmartTV["📺 Smart TV (Wi-Fi)"]
        end
    end

    %% Luồng kết nối
    ClientMobile -->|Yêu cầu truy cập từ xa| Tunnel
    Tunnel -->|Chui qua Firewall an toàn| Router
    Router -->|Chỉ cho phép tới| ESP_Hub

    %% Điều khiển trong mạng LAN
    ESP_Hub -.->|Cách ly bảo mật, không đụng tới| MainPC
    ESP_Hub -->|Lệnh HTTP / API Local| SmartPlug
    ESP_Hub -->|Lệnh Wi-Fi Local| FanReceiver
    ESP_Hub -->|Local IP Protocol| SmartTV