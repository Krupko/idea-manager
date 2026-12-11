import { describe, it, expect } from 'vitest';
import { getDeadlineStatus, getDeadlineLabel } from './deadline';
import { addDays, format } from 'date-fns';

const daysFromNow = (days: number) => format(addDays(new Date(), days), 'yyyy-MM-dd');

describe('getDeadlineStatus', () => {
  it('должен возвращать "overdue" для прошедшей даты', () => {
    expect(getDeadlineStatus(daysFromNow(-1))).toBe('overdue');
    expect(getDeadlineStatus(daysFromNow(-10))).toBe('overdue');
  });

  it('должен возвращать "danger" для дедлайна сегодня и завтра', () => {
    expect(getDeadlineStatus(daysFromNow(0))).toBe('danger');
    expect(getDeadlineStatus(daysFromNow(1))).toBe('danger');
  });

  it('доджен возвращать "warning" для дедлайна через 2-3 дня', () => {
    expect(getDeadlineStatus(daysFromNow(2))).toBe('warning');
    expect(getDeadlineStatus(daysFromNow(3))).toBe('warning');
  });

  it('должен возвращать "safe" для дедлайна через 4 и более дней', () => {
    expect(getDeadlineStatus(daysFromNow(4))).toBe('safe');
    expect(getDeadlineStatus(daysFromNow(30))).toBe('safe');
  });
});

describe('getDeadlineLbel', () => {
  it('доджен возвращать текст "Просрочено на № дн." для прошедших дат', () => {
    expect(getDeadlineLabel(daysFromNow(-1))).toBe('Просрочено на 1 дн.');
    expect(getDeadlineLabel(daysFromNow(-5))).toBe('Просрочено на 5 дн.');
  });

  it('должен возвращфть "Сегодня!" для сегодняшней даты', () => {
    expect(getDeadlineLabel(daysFromNow(0))).toBe('Сегодня!');
  });

  it('должен возвращать "Завтра" для завтрашней даты', () => {
    expect(getDeadlineLabel(daysFromNow(1))).toBe('Завтра');
  });

  it('доджен возвращать "Осталось № дн." для 2-3 дней', () => {
    expect(getDeadlineLabel(daysFromNow(2))).toBe('Осталось 2 дн.');
    expect(getDeadlineLabel(daysFromNow(3))).toBe('Осталось 3 дн.');
  });
});
