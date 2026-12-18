export type RoomFitStatus = 'IDEAL' | 'TIGHT' | 'TOO_LARGE';

export interface RoomFitResult {
  status: RoomFitStatus;
  fitsWithWalkway: boolean;
  fitsPhysically: boolean;
  walkwayMinCm: number;
  message: string;
}

const WALKWAY_NEED_CM = 60;

/**
 * Pure room-fit calculation matching client/src/pages/customer/ProductDetailPage.tsx.
 * Checks both normal and 90-degree rotated orientations with >= 60 cm walkway clearance.
 */
export function checkRoomFit(
  prodW: number,
  prodD: number,
  roomW: number,
  roomL: number
): RoomFitResult {
  const pw = Number(prodW) || 0;
  const pd = Number(prodD) || 0;
  const rw = Number(roomW) || 0;
  const rl = Number(roomL) || 0;

  if (pw <= 0 || pd <= 0 || rw <= 0 || rl <= 0) {
    return {
      status: 'TOO_LARGE',
      fitsWithWalkway: false,
      fitsPhysically: false,
      walkwayMinCm: WALKWAY_NEED_CM,
      message: 'Kích thước sản phẩm hoặc không gian phòng không hợp lệ.',
    };
  }

  const fitsRoom =
    (pw <= rw && pd + WALKWAY_NEED_CM <= rl) ||
    (pw <= rl && pd + WALKWAY_NEED_CM <= rw);

  if (fitsRoom) {
    return {
      status: 'IDEAL',
      fitsWithWalkway: true,
      fitsPhysically: true,
      walkwayMinCm: WALKWAY_NEED_CM,
      message: 'Vừa vặn lý tưởng! Không gian còn tối thiểu 60 cm lối đi thoáng đãng.',
    };
  }

  const barelyFits = (pw <= rw && pd <= rl) || (pw <= rl && pd <= rw);

  if (barelyFits) {
    return {
      status: 'TIGHT',
      fitsWithWalkway: false,
      fitsPhysically: true,
      walkwayMinCm: WALKWAY_NEED_CM,
      message: 'Đặt vừa nhưng khoảng trống lối đi dưới 60 cm, có thể hơi chật khi di chuyển.',
    };
  }

  return {
    status: 'TOO_LARGE',
    fitsWithWalkway: false,
    fitsPhysically: false,
    walkwayMinCm: WALKWAY_NEED_CM,
    message: 'Kích thước sản phẩm lớn hơn khu vực dự kiến. Hãy cân nhắc phiên bản nhỏ hơn.',
  };
}
