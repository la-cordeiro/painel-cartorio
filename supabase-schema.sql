-- Tabela de pendências (Kanban)
create table if not exists pendencias (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  descricao text,
  origem text not null default 'manual', -- manual | crc | email | digisac
  status text not null default 'a_fazer', -- a_fazer | em_andamento | concluido
  responsavel text,
  created_at timestamptz default now()
);

-- Tabela de despesas e obrigações mensais
create table if not exists despesas (
  id uuid primary key default gen_random_uuid(),
  descricao text not null,
  tipo text not null default 'despesa', -- despesa | obrigacao
  valor numeric(10,2),
  vencimento date,
  status text not null default 'pendente', -- pendente | pago | isento
  mes_ref text not null, -- formato AAAA-MM
  created_at timestamptz default now()
);

-- Tabela de escrituras
create table if not exists escrituras (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'compra_venda', -- compra_venda | doacao | permuta | procuracao | declaracao | inventario | outro
  partes text not null,
  descricao text,
  status text not null default 'entrada', -- entrada | em_andamento | aguardando_docs | pronto | entregue
  valor numeric(10,2),
  data_entrada date not null default current_date,
  data_prevista date,
  created_at timestamptz default now()
);

-- Acesso só para quem entrou com login (cadastro público desativado no Supabase Auth)
alter table pendencias enable row level security;
alter table despesas enable row level security;
alter table escrituras enable row level security;

drop policy if exists "acesso publico pendencias" on pendencias;
drop policy if exists "acesso publico despesas" on despesas;
drop policy if exists "acesso publico escrituras" on escrituras;

create policy "equipe pendencias" on pendencias for all to authenticated using (true) with check (true);
create policy "equipe despesas" on despesas for all to authenticated using (true) with check (true);
create policy "equipe escrituras" on escrituras for all to authenticated using (true) with check (true);

-- Acompanhamento das escrituras (10/12/2026)
alter table escrituras add column if not exists proximo_passo text;
alter table escrituras add column if not exists link_conversa text;
alter table escrituras add column if not exists atualizado_em date default current_date;
