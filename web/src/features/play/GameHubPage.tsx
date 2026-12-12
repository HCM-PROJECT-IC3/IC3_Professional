import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowUpRight, Award, CheckCircle2, Target } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { PageHeader } from '@/components/shared/PageHeader';
import { ARENA, DAILY_BONUS_XP, DAILY_GAME_GOAL, MINIGAMES, SIMULATORS, readGame, type GameEntry } from '@/features/play/games';
import { WATCH_KEYS } from '@/features/student/progress';
import { useStorageVersion } from '@/hooks/useStorageVersion';
import { legacyUrl } from '@/lib/utils';

/* Khu vui chơi — gom Đấu trường, mini-game, mô phỏng. Mỗi thẻ MỞ TRANG CŨ (game chạy, ghi XP như trước).
   Số liệu (nhiệm vụ hôm nay, số lượt) đọc eduquiz_gamestate trên máy — 0 Firebase. */

// 13/12/2026: mỗi game là 1 hàng trong danh sách kẻ dòng (trước: lưới thẻ có ô icon màu — kiểu trang mẫu).
// Icon nhỏ cạnh tên, nhãn kỹ năng và số lượt ở bên phải, cả hàng bấm được.
function GameRow({ g, plays }: { g: GameEntry; plays?: number }) {
  const Icon = g.icon;
  return (
    <li>
      <a
        href={legacyUrl(g.page)}
        className="group flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-accent focus-visible:bg-accent sm:flex-nowrap"
      >
        <span className="min-w-0 flex-1 basis-64">
          <span className="flex items-center gap-2 font-medium">
            <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            {g.title}
          </span>
          <span className="mt-0.5 block text-sm text-muted-foreground">{g.desc}</span>
        </span>
        <span className="flex shrink-0 flex-wrap items-center gap-1.5">
          {g.skill && <Badge>{g.skill}</Badge>}
          {plays !== undefined && plays > 0 && <Badge tone="blue">Đã chơi {plays} lượt</Badge>}
        </span>
        <span className="hidden shrink-0 items-center gap-1 text-sm font-medium text-primary sm:flex">
          Chơi <ArrowUpRight className="size-3.5" aria-hidden />
        </span>
      </a>
    </li>
  );
}

function Section({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">{children}</ul>
    </section>
  );
}

export function GameHubPage() {
  const version = useStorageVersion(WATCH_KEYS);
  const { daily, counts, s } = useMemo(() => readGame(), [version]);
  const done = daily.done || daily.games >= DAILY_GAME_GOAL;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Khu vui chơi"
        description="Ôn bài bằng trò chơi. Kết quả và XP lưu ngay trên máy em."
        actions={
          <Link to="/thanh-tich" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <Award /> Thành tích · {s.xp.toLocaleString('vi-VN')} XP
          </Link>
        }
      />

      <Card className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
        {done ? <CheckCircle2 className="size-5 shrink-0 text-step-2" aria-hidden /> : <Target className="size-5 shrink-0 text-step-3" aria-hidden />}
        <div className="min-w-0 flex-1 basis-56">
          <p className="font-semibold">{done ? 'Đã xong nhiệm vụ hôm nay' : `Nhiệm vụ hôm nay: chơi ${DAILY_GAME_GOAL} ván mini-game`}</p>
          <p className="text-sm text-muted-foreground">
            {done ? `Đã nhận +${DAILY_BONUS_XP} XP. Mai có nhiệm vụ mới.` : `Còn ${DAILY_GAME_GOAL - daily.games} ván, xong được +${DAILY_BONUS_XP} XP.`}
          </p>
        </div>
        <div className="w-full sm:w-48">
          <Progress value={(Math.min(daily.games, DAILY_GAME_GOAL) / DAILY_GAME_GOAL) * 100} label="Tiến độ nhiệm vụ hôm nay" />
          <p className="mt-1 text-right text-xs tabular-nums text-muted-foreground">
            {Math.min(daily.games, DAILY_GAME_GOAL)}/{DAILY_GAME_GOAL} ván
          </p>
        </div>
      </Card>

      <Section title="Đấu trường" desc="Chơi bộ câu hỏi theo kiểu game, một mình hoặc cùng cả lớp.">
        {ARENA.map((g) => (
          <GameRow key={g.id} g={g} />
        ))}
      </Section>

      <Section title="Mini-game" desc="Mỗi ván tính vào nhiệm vụ hôm nay.">
        {MINIGAMES.map((g) => (
          <GameRow key={g.id} g={g} plays={g.gameId ? counts[g.gameId] || 0 : undefined} />
        ))}
      </Section>

      <Section title="Mô phỏng & thư viện" desc="Thực hành như trên máy thật.">
        {SIMULATORS.map((g) => (
          <GameRow key={g.id} g={g} plays={g.gameId ? counts[g.gameId] || 0 : undefined} />
        ))}
      </Section>
    </div>
  );
}
