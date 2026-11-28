export const unitKey = (topicId: string, unitId: string) => `${topicId}/${unitId}`;

export const activityKey = (topicId: string, unitId: string, activityId: string) =>
  `${topicId}/${unitId}/${activityId}`;
