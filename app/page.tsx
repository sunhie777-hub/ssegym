"use client";

import { Activity, CalendarDays, ChevronLeft, ChevronRight, CircleUserRound, ClipboardList, CreditCard, Dumbbell, KeyRound, LogIn, Pencil, Plus, Search } from "lucide-react";
import { flushSync } from "react-dom";
import { useRef, useState, type FormEvent } from "react";
import styles from "./members.module.css";

const registrationFields = [
  ["group", "회원 그룹"],
  ["gender", "성별"],
  ["birthDate", "생년월일"],
  ["ageGroup", "연령대"],
  ["postalCode", "우편번호"],
  ["address", "주소"],
  ["rf", "RF 번호"],
  ["noticePhone", "입실 통보 번호"],
  ["staff", "담당 직원"],
] as const;

type Registration = Partial<Record<(typeof registrationFields)[number][0], string>>;

type Member = {
  id: number;
  name: string;
  phone: string;
  trainer: string;
  memo: string;
  registration?: Registration;
  photo?: string;
  pass?: { name: string; start: string; end: string; paid: number };
  visits: string[];
  locker?: string;
  consultation?: string;
  weight?: number;
};

const today = "2026-12-07";
const lockers = ["A-01", "A-02", "A-03", "A-04", "B-01", "B-02"];
const initialMembers: Member[] = [
  { id: 1001, name: "김서윤", phone: "010-0000-1001", trainer: "한지우", memo: "평일 저녁에 주로 방문합니다.", pass: { name: "헬스 3개월", start: "2026-11-24", end: "2027-02-23", paid: 180000 }, visits: ["2026-12-01", "2026-12-03", "2026-12-05"], consultation: "주 3회 운동을 목표로 상담했습니다.", weight: 58.4 },
  { id: 1002, name: "이도현", phone: "010-0000-1002", trainer: "박지민", memo: "", pass: { name: "헬스 1개월", start: "2026-11-01", end: "2026-11-30", paid: 70000 }, visits: ["2026-11-18"] },
  { id: 1003, name: "박하린", phone: "010-0000-1003", trainer: "한지우", memo: "", pass: { name: "헬스 6개월", start: "2026-12-01", end: "2027-05-31", paid: 320000 }, visits: [], locker: "A-02" },
];

function status(member: Member) {
  if (!member.pass) return "이용권 없음";
  if (member.pass.end < today) return "만료";
  return member.pass.start <= today ? "이용 중" : "이용 예정";
}

function Calendar({ visits }: { visits: string[] }) {
  const [offset, setOffset] = useState(0);
  const first = new Date(Date.UTC(2026, 11 + offset, 1));
  const year = first.getUTCFullYear();
  const month = first.getUTCMonth();
  const prefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const monthlyVisits = visits.filter((visit) => visit.startsWith(prefix));

  return <>
    <div className={styles.calendarHeader}>
      <button aria-label="이전 달" onClick={() => setOffset(offset - 1)}><ChevronLeft size={16} /></button>
      <strong>{year}년 {month + 1}월</strong>
      <button aria-label="다음 달" onClick={() => setOffset(offset + 1)}><ChevronRight size={16} /></button>
    </div>
    <div className={styles.calendar}>
      {["일", "월", "화", "수", "목", "금", "토"].map((day) => <small key={day}>{day}</small>)}
      {Array.from({ length: first.getUTCDay() }, (_, index) => <span key={`blank-${index}`} />)}
      {Array.from({ length: days }, (_, index) => {
        const day = index + 1;
        const date = `${prefix}-${String(day).padStart(2, "0")}`;
        const visited = monthlyVisits.includes(date);
        return <span key={day} className={visited ? styles.visited : undefined} aria-label={`${day}일${visited ? " 방문" : ""}`}>{day}</span>;
      })}
    </div>
    <p className={styles.muted}>{monthlyVisits.length ? `이번 달 방문 ${monthlyVisits.length}일` : "이번 달 방문 기록이 없습니다."}</p>
  </>;
}

export default function Home() {
  const [members, setMembers] = useState(initialMembers);
  const [selected, setSelected] = useState(1001);
  const [query, setQuery] = useState("");
  const [lockerQuery, setLockerQuery] = useState("");
  const [mode, setMode] = useState<"new" | "edit" | "locker">("new");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [formVersion, setFormVersion] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);

  const search = query.trim().toLowerCase();
  const matches = members.filter((member) => {
    const fields = [member.name, String(member.id), member.phone, member.phone.replaceAll("-", ""), member.memo, member.registration?.address ?? ""];
    return fields.some((field) => field.toLowerCase().includes(search)) &&
      (member.locker ?? "").toLowerCase().includes(lockerQuery.trim().toLowerCase());
  });
  const member = matches.find(({ id }) => id === selected) ?? matches[0];
  const pass = member?.pass;
  const state = member ? status(member) : "";
  const remaining = pass ? Math.max(0, (Date.parse(pass.end) - Date.parse(today)) / 86400000) : 0;

  function open(mode: "new" | "edit" | "locker") {
    flushSync(() => {
      setMode(mode);
      setFormVersion((version) => version + 1);
      setError("");
    });
    dialog.current?.showModal();
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    if (mode === "locker" && member) {
      const locker = String(fields.get("locker"));
      if (!lockers.includes(locker) || members.some((item) => item.id !== member.id && item.locker === locker)) {
        setError("이미 배정된 락커입니다. 빈 락커를 선택하세요.");
        return;
      }
      setMembers((items) => items.map((item) => item.id === member.id ? { ...item, locker } : item));
      setQuery("");
      setLockerQuery("");
      setSelected(member.id);
      setNotice(`${member.name} 회원에게 ${locker} 락커를 배정했습니다.`);
    } else {
      const name = String(fields.get("name")).trim();
      if (!name) {
        setError("이름을 입력하세요.");
        return;
      }
      const registration = Object.fromEntries(registrationFields.map(([key]) => [key, String(fields.get(key) ?? "").trim()]));
      const details = { name, registration, phone: String(fields.get("phone")).trim(), trainer: String(fields.get("trainer")).trim(), memo: String(fields.get("memo")).trim() };
      const entry = mode === "edit" && member
        ? { ...member, ...details }
        : { id: Math.max(...members.map(({ id }) => id)) + 1, ...details, visits: [] };
      setMembers((items) => mode === "edit" ? items.map((item) => item.id === entry.id ? entry : item) : [...items, entry]);
      setQuery("");
      setLockerQuery("");
      setSelected(entry.id);
      setNotice(mode === "new" ? "회원을 등록했습니다." : "회원 정보를 저장했습니다.");
    }
    dialog.current?.close();
  }

  function checkIn() {
    if (!member) return;
    if (state !== "이용 중" || member.visits.includes(today)) {
      setNotice(state !== "이용 중" ? "유효한 이용권이 있어야 입실할 수 있습니다." : "오늘 입실 기록이 이미 있습니다.");
      return;
    }
    setMembers((items) => items.map((item) => item.id === member.id ? { ...item, visits: [...item.visits, today] } : item));
    setNotice(`${member.name} 회원의 입실을 기록했습니다.`);
  }

  return <div className={styles.shell}>
    <header className={styles.top}><div className={styles.brand}><span><Dumbbell size={21} /></span> 핏데스크</div><span className={styles.demo}>시안 기준일 {today}</span></header>
    <div className={styles.frame}>
      <nav className={styles.rail} aria-label="회원관리 메뉴">
        <a href="#member-search">회원검색</a>
        <button onClick={() => open("new")}><Plus size={15} /> 신규등록</button>
        {member && <><a href="#visits">방문내역</a><a href="#lockers">락커현황</a></>}
      </nav>
      <main className={styles.main}>
        <div className={styles.heading}><h1>회원관리</h1></div>
        <div className={styles.workspace}>
          <section className={styles.panel} aria-label="회원 검색 결과">
            <div className={styles.listHeader}>
              <label className={styles.searchLabel}>회원검색
                <span className={styles.search}><Search size={15} /><input id="member-search" type="search" placeholder="이름, 번호, 전화, 주소, 메모" value={query} onChange={(event) => { setQuery(event.target.value); setNotice(""); }} /></span>
              </label>
              <label className={styles.searchLabel}>락커번호 검색
                <span className={styles.search}><input type="search" placeholder="A-02" value={lockerQuery} onChange={(event) => { setLockerQuery(event.target.value); setNotice(""); }} /></span>
              </label>
              <small>검색 결과 {matches.length}명</small>
            </div>
            <div className={styles.results}>
          {matches.map((item) => <button key={item.id} className={styles.memberButton} aria-pressed={member?.id === item.id} onClick={() => { setSelected(item.id); setNotice(""); }}>
            <span className={styles.avatar}>{item.name.slice(0, 1)}</span><span><strong>{item.name}</strong><small>#{item.id} · {item.phone || "전화 미등록"}</small></span>
          </button>)}
          {!matches.length && <p className={styles.empty}>검색 결과가 없습니다.</p>}
            </div>
          </section>
        <div className={styles.details}>
          {!member ? <section className={styles.panel}><p className={styles.empty}>검색어를 바꾸거나 신규 회원을 등록하세요.</p></section> : <>
            <section className={`${styles.panel} ${styles.profile}`} aria-label="회원 상세">
              <div className={styles.validity}><span><CalendarDays size={17} /> 최종 유효기간</span><strong>{pass ? `${pass.start} ~ ${pass.end}` : "등록된 이용권 없음"}</strong>{pass && state !== "만료" && <span className={styles.days}>남은 일수 {remaining}일</span>}</div>
              <div className={styles.profileBody}>
                <div className={styles.photoArea}>
                  <div className={styles.photo}>
                    {member.photo
                      // eslint-disable-next-line @next/next/no-img-element -- Local file preview.
                      ? <img src={member.photo} alt={`${member.name} 회원 사진`} />
                      : <><CircleUserRound size={36} aria-hidden="true" /><span>등록된 사진 없음</span></>}
                  </div>
                  <label className={styles.photoInput}>사진 선택
                    <input type="file" accept="image/*" onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = "";
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const photo = reader.result;
                        if (typeof photo === "string") {
                          setMembers((items) => items.map((item) => item.id === member.id ? { ...item, photo } : item));
                        }
                      };
                      reader.readAsDataURL(file);
                    }} />
                  </label>
                </div>
                <div className={styles.profileInfo}>
                  <div className={styles.profileHeader}>
                    <div className={styles.name}><h2>{member.name}</h2><span className={state === "이용 중" ? styles.active : styles.inactive}>{state}</span></div>
                  </div>
                  <dl className={styles.fields}>
                    <div><dt>회원번호</dt><dd>{member.id}</dd></div>
                    <div><dt>휴대전화</dt><dd>{member.phone || "미등록"}</dd></div>
                    <div><dt>담당 트레이너</dt><dd>{member.trainer || "미지정"}</dd></div>
                    {registrationFields.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{member.registration?.[key] || "—"}</dd></div>)}
                  </dl>
                </div>
                <div className={styles.memo}><h3>회원 메모</h3><p>{member.memo || "등록된 메모 없음"}</p></div>
              </div>
              <div className={styles.profileActions}>
                <button onClick={() => open("edit")}><Pencil size={15} /> 정보 수정</button>
                <button className={styles.primary} onClick={checkIn}><LogIn size={16} /> 입실 처리</button>
                <a href="#visits">방문 내역</a>
                <a href="#lockers">락커 현황</a>
              </div>
            </section>
            <section className={styles.panel} aria-labelledby="history-title">
              <div className={styles.historyHeader}>
                <h2 id="history-title" className={styles.cardTitle}><CreditCard size={18} /> 이용권 · 락커 내역</h2>
                <strong>수납 합계 {(pass?.paid ?? 0).toLocaleString("ko-KR")}원</strong>
              </div>
              {pass || member.locker ? <div className={styles.tableWrap} role="region" aria-labelledby="history-title" tabIndex={0}>
                <table>
                  <thead><tr><th scope="col">종류</th><th scope="col">항목</th><th scope="col">결제일</th><th scope="col">사용 기간</th><th scope="col">수납 금액</th></tr></thead>
                  <tbody>
                    {pass && <tr><td>수강비</td><td>{pass.name}</td><td>{pass.start}</td><td>{pass.start} ~ {pass.end}</td><td>{pass.paid.toLocaleString("ko-KR")}원</td></tr>}
                    {member.locker && <tr><td>락커 등록</td><td>{member.locker}</td><td>—</td><td>—</td><td>—</td></tr>}
                  </tbody>
                </table>
              </div> : <p className={styles.empty}>이용권 및 락커 내역이 없습니다.</p>}
            </section>
            <div className={styles.lower}>
              <section id="visits" className={styles.panel}><h2 className={styles.cardTitle}><CalendarDays size={18} /> 방문 내역</h2><div className={styles.cardBody}><Calendar key={member.id} visits={member.visits} /></div></section>
              <div className={styles.details}>
                <section id="lockers" className={styles.panel}><h2 className={styles.cardTitle}><KeyRound size={18} /> 락커 사용 현황</h2><div className={`${styles.cardBody} ${styles.locker}`}><strong>{member.locker ?? "배정된 락커 없음"}</strong><button onClick={() => open("locker")}>{member.locker ? "락커 변경" : "락커 배정"}</button></div></section>
                <section className={styles.panel}><h2 className={styles.cardTitle}><ClipboardList size={18} /> 상담 내역</h2><p className={styles.cardBody}>{member.consultation ?? "등록된 상담 내역이 없습니다."}</p></section>
                <section className={styles.panel}><h2 className={styles.cardTitle}><Activity size={18} /> 체성분 내역</h2><p className={styles.cardBody}>{member.weight ? `2026-12-05 측정 · 체중 ${member.weight} kg` : "등록된 측정 내역이 없습니다."}</p></section>
              </div>
            </div>
          </>}
          <div role="status" className={notice ? styles.notice : undefined}>{notice}</div>
        </div>
      </div>
      </main>
    </div>
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="form-title">
      <form key={formVersion} onSubmit={save}>
        <h2 id="form-title">{mode === "new" ? "신규 회원 등록" : mode === "edit" ? "회원 정보 수정" : "락커 배정"}</h2>
        {mode === "locker" ? <label>락커 번호<select name="locker" defaultValue={member?.locker ?? ""} required><option value="" disabled>락커를 선택하세요</option>{lockers.map((locker) => <option key={locker} value={locker}>{locker}{members.some((item) => item.id !== member?.id && item.locker === locker) ? " · 사용 중" : locker === member?.locker ? " · 현재 배정" : " · 비어 있음"}</option>)}</select></label> : <>
          <label>이름<input name="name" required maxLength={40} defaultValue={mode === "edit" ? member?.name : ""} /></label>
          <label>휴대전화<input name="phone" type="tel" maxLength={30} defaultValue={mode === "edit" ? member?.phone : ""} /></label>
          <label>담당 트레이너<input name="trainer" maxLength={40} defaultValue={mode === "edit" ? member?.trainer : ""} /></label>
          <div className={styles.registrationForm}>
            {registrationFields.map(([key, label]) => <label key={key}>{label}<input
              name={key}
              type={key === "birthDate" ? "date" : key === "noticePhone" ? "tel" : "text"}
              maxLength={key === "address" ? 150 : 40}
              defaultValue={mode === "edit" ? member?.registration?.[key] : ""}
            /></label>)}
          </div>
          <label>회원 메모<textarea name="memo" maxLength={250} defaultValue={mode === "edit" ? member?.memo : ""} /></label>
        </>}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.actions}><button type="button" onClick={() => dialog.current?.close()}>취소</button><button className={styles.primary} type="submit">저장</button></div>
      </form>
    </dialog>
  </div>;
}
