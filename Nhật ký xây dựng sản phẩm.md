# 1. Lên ý tưởng
- Đã sử dụng AI để tạo một vài ý tưởng. Chọn "Stream Health & EPG Inspector" để xây dựng ứng dụng với bài toán là: "Theo dõi lịch thi đấu/sự kiện trực tiếp qua nhiều nguồn dễ gặp link chết, lệch múi giờ hoặc giật lag không rõ nguyên nhân".
- Dùng AI để tạo prompt và chuẩn bị copy/paste lên Google AI Studio.
![[/images/Pasted image 20261231210518.png]]
# 2. Quá trình build app
- Đưa prompt lên Google AI Studio để build app, sau đó sync lên Github lần đầu.
![[images/Pasted image 20261231210840.png]]
![[images/Pasted image 20261231210938.png]]
- Trong quá trình sync và build APKs đã phát sinh lỗi do **Gradle 9.6.0** đã xóa API nội bộ InternalProblems. Đã dùng Google AI Studio để fix và publish lên Github.
![[images/Pasted image 20261231211222.png]]
- Sau một quá trình trao đổi với Google AI Studio, APKs đã build thành công.
![[images/Pasted image 20261231220318.png]]
# 3. Test app
- Sử dụng máy thật để test, các chức năng cơ bản đầy đủ, tối ưu tốt giao diện cho điện thoại.
![[images/Pasted image 20261231220609.png]]