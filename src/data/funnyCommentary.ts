import { Game2DCategory } from '../types/picker';

export const FUNNY_BUBBLES: string[] = [
  'Đừng nhìn em mà!!',
  'Em thuộc bài rồi... nhưng run!',
  'Cứu tui với bạn ơi!!',
  'Thầy/cô ơi tha em hôm nay!',
  'Ủa sao tự dưng tới lượt mình?!',
  'Nín thở... nín thở...',
  'Nhường bạn kế bên đi!',
  'Hôm nay em quên mang kính!',
  'Chạy lẹ không toang!!',
  'Xin vía 10 điểm!',
  'Tim đập 200 nhịp/phút!',
  'Định mệnh đừng gọi tên tui!',
];

const EARLY_LINES = [
  'MC Sân Khấu: Ai đang cúi đầu giả vờ nhặt bút thì ngẩng lên ngay nhé!',
  'MC Sân Khấu: Khởi động nhẹ nhàng, nụ cười trên môi nhưng tim bắt đầu rung!',
  'MC Sân Khấu: Tất cả học sinh đều bình đẳng... trước vòng xoay định mệnh!',
  'MC Sân Khấu: Thầy/cô đang cười rất tươi, một điềm báo cực kỳ kịch tính!',
];

const MID_LINES_BY_CAT: Record<Game2DCategory, string[]> = {
  racing: [
    'MC Sân Khấu: Bẻ lái khét lẹt! Có bạn vừa bật chế độ "né bảng đen"!',
    'MC Sân Khấu: Khoảng cách chỉ tính bằng milimet, ai sẽ lên bục phát biểu đây?',
    'MC Sân Khấu: Cú bứt tốc không tưởng từ làn ngoài cùng!',
  ],
  arcade: [
    'MC Sân Khấu: Lực hấp dẫn và nhân phẩm đang tranh cãi nảy lửa!',
    'MC Sân Khấu: Nhịp quay chậm dần... cả lớp bắt đầu nín thở theo từng tiếng lách cách!',
    'MC Sân Khấu: Sắp chốt đơn rồi, ai chưa ôn bài xin niệm thần chú gấp!',
  ],
  survival: [
    'MC Sân Khấu: Pha né đòn đi vào lòng đất! Người trụ lại mới là người được chọn!',
    'MC Sân Khấu: Từng bạn lần lượt thoát nạn trong gang tấc đầy tiếc nuối(?)!',
    'MC Sân Khấu: Áp lực đang dồn lên những cái tên cuối cùng trên sân khấu!',
  ],
  adventure: [
    'MC Sân Khấu: Bất ngờ nối tiếp bất ngờ, không ai đoán trước được cú chốt hạ!',
    'MC Sân Khấu: Khoảnh khắc lật kèo kinh điển chuẩn bị xuất hiện!',
    'MC Sân Khấu: Chỉ còn vài bước nữa là chạm tới tấm vé "lên bảng danh dự"!',
  ],
};

const CLIMAX_LINES = [
  'KHOẢNH KHẮC 4D CÂN NÃO: ĐỪNG CHỚP MẮT — SẮP LỘ DIỆN RỒI!!',
  'TIM ĐẬP CHÂN RUN: 3 GIÂY CUỐI QUYẾT ĐỊNH TẤT CẢ!!',
  'ĐỈNH ĐIỂM KỊCH TÍNH: CÁI TÊN ĐỊNH MỆNH ĐANG CHỜ GÕ CỬA!!',
];

const WINNER_QUIPS = [
  'Cả lớp cho một tràng pháo tay thật to tiễn bạn {name} lên bảng nào!',
  'Chúc mừng {name} đã xuất sắc rinh giải "Ngôi Sao May Mắn" hôm nay!',
  'Định mệnh đã gọi tên {name} — không trượt đi đâu được phát nào!',
  'Xin mời {name} bước lên sân khấu trong tiếng reo hò của toàn thể lớp!',
  'Vũ trụ đã gửi tín hiệu: Hôm nay chắc chắn là ngày tỏa sáng của {name}!',
];

export function getCommentaryLine(
  elapsedSec: number,
  category: Game2DCategory,
  seed: number
): string {
  if (elapsedSec < 4.2) {
    return EARLY_LINES[seed % EARLY_LINES.length];
  }
  if (elapsedSec < 11.2) {
    const list = MID_LINES_BY_CAT[category];
    const idx = (seed + Math.floor((elapsedSec - 4) / 3.5)) % list.length;
    return list[idx];
  }
  return CLIMAX_LINES[(seed + Math.floor(elapsedSec)) % CLIMAX_LINES.length];
}

export function getWinnerQuip(studentName: string, seed: number): string {
  const template = WINNER_QUIPS[seed % WINNER_QUIPS.length];
  return template.replace('{name}', studentName);
}
