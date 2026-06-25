import { useState, useEffect } from "react";
import { supabase } from "./supabase";

const TURNOS = ["Manhã", "Noite"];
const TAMANHOS = ["PP", "P", "M", "G", "GG", "XG"];

const CORES_DISPONIVEIS = [
  { bg: "#12355b", text: "#e3f2ff", border: "#4a90e2", nome: "Azul INCC" },
  { bg: "#14532d", text: "#dcfce7", border: "#22c55e", nome: "Verde" },
  { bg: "#312e81", text: "#e0e7ff", border: "#6366f1", nome: "Roxo" },
  { bg: "#78350f", text: "#ffedd5", border: "#f97316", nome: "Âmbar" },
  { bg: "#7f1d1d", text: "#fee2e2", border: "#f97373", nome: "Vinho" },
  { bg: "#831843", text: "#ffe4f1", border: "#f472b6", nome: "Rosa" },
  { bg: "#064e3b", text: "#ccfbf1", border: "#14b8a6", nome: "Teal" },
  { bg: "#374151", text: "#e5e7eb", border: "#9ca3af", nome: "Cinza" },
];

const hoje = () => new Date().toISOString().split("T")[0];

const formatDate = (iso) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

const mesLabel = (iso) => {
  const [y, m] = iso.split("-");
  const meses = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
  return `${meses[parseInt(m) - 1]}/${y}`;
};

const initials = (nome) =>
  nome.split(" ").filter(Boolean).map((n) => n[0]).slice(0, 2).join("");

const normalize = (str) =>
  (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const C = {
  bg: "#020617",
  card: "#0d1929",
  cardAlt: "#020b23",
  border: "#1f2937",
  text: "#e5e7eb",
  muted: "#9ca3af",
  faint: "#6b7280",
  input: "#020617",
  inputBorder: "#374151",
  btnBorder: "#4b5563",
  primaryBg: "#0f172a",
  primaryBorder: "#38bdf8",
  primaryText: "#e0f2fe",
  successBg: "#022c22",
  successText: "#a7f3d0",
  warnBg: "#451a03",
  warnText: "#fed7aa",
  dangerBg: "#1f2933",
  dangerBorder: "#f97316",
  dangerText: "#fed7aa",
};

const RelatorioPorCultoMembros = ({ culto, checkins, ministerios, cor }) => {
  const usados = checkins.filter((ck) => ck.status); // qualquer status
  if (!usados.length) {
    return (
      <div
        style={{
          color: "#9ca3af",
          fontSize: 14,
          textAlign: "center",
          padding: "1.5rem 0",
        }}
      >
        Nenhum membro registrado neste culto.
      </div>
    );
  }

  const porMembro = {};
  usados.forEach((ck) => {
    porMembro[ck.membro_id] = ck;
  });
  const lista = Object.values(porMembro).sort((a, b) =>
    a.membro_nome.localeCompare(b.membro_nome, "pt-BR")
  );

  return (
    <>
      <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 8 }}>
        {lista.length} membro(s) servindo em {formatDate(culto.data)} —{" "}
        {culto.turno}
      </div>
      {lista.map((ck) => {
        const min = ministerios.find((m) => m.id === ck.ministerio_id);
        const c = cor(ck.ministerio_id);
        return (
          <div
            key={ck.membro_id}
            style={{
              background: "#0d1929",
              border: "1px solid #1f2937",
              borderRadius: 16,
              padding: "10px 14px",
              marginBottom: 8,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 999,
                    background: c.bg,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 12,
                    fontWeight: 600,
                    color: c.text,
                  }}
                >
                  {initials(ck.membro_nome)}
                </div>
                <div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#e5e7eb",
                    }}
                  >
                    {ck.membro_nome}
                  </div>
                  <div style={{ fontSize: 11, color: "#9ca3af" }}>
                    {min?.nome || "Sem ministério"}
                  </div>
                </div>
              </div>
              <span
                style={{
                  fontSize: 11,
                  padding: "3px 10px",
                  borderRadius: 999,
                  background:
                    ck.status === "retirado" ? "#451a03" : "#022c22",
                  color:
                    ck.status === "retirado" ? "#fed7aa" : "#a7f3d0",
                  fontWeight: 600,
                }}
              >
                {ck.status === "retirado" ? "Retirado" : "Devolvido"}
              </span>
            </div>
          </div>
        );
      })}
    </>
  );
};

const RelatorioPorCultoMinisterios = ({
  culto,
  checkins,
  ministerios,
  cor,
}) => {
  const usados = checkins.filter((ck) => ck.status);
  if (!usados.length) {
    return (
      <div
        style={{
          color: "#9ca3af",
          fontSize: 14,
          textAlign: "center",
          padding: "1.5rem 0",
        }}
      >
        Nenhum membro registrado neste culto.
      </div>
    );
  }

  const map = {};
  usados.forEach((ck) => {
    const minId = ck.ministerio_id;
    if (!map[minId]) {
      map[minId] = {
        minId,
        membrosSet: new Set(),
      };
    }
    map[minId].membrosSet.add(ck.membro_id);
  });

  const lista = Object.values(map).map((m) => ({
    minId: m.minId,
    qtd: m.membrosSet.size,
    nome:
      ministerios.find((mi) => mi.id === m.minId)?.nome || "Sem ministério",
  }));

  lista.sort((a, b) => b.qtd - a.qtd);

  return (
    <>
      <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 8 }}>
        Quantidade de pessoas por ministério em {formatDate(culto.data)} —{" "}
        {culto.turno}
      </div>
      {lista.map((m) => {
        const c = cor(m.minId);
        return (
          <div key={m.minId} style={{ ...{
              background: "#0d1929",
              border: "1px solid #1f2937",
              borderRadius: 16,
              padding: "10px 14px",
              marginBottom: 8,
            } }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 999,
                    background: c.bg,
                    border: `1px solid ${c.border}`,
                  }}
                />
                <div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#e5e7eb",
                    }}
                  >
                    {m.nome}
                  </div>
                </div>
              </div>
              <span
                style={{
                  fontSize: 11,
                  padding: "3px 10px",
                  borderRadius: 999,
                  background: "#020617",
                  color: "#e5e7eb",
                }}
              >
                {m.qtd} pessoa(s)
              </span>
            </div>
          </div>
        );
      })}
    </>
  );
};

const exportarPDFPorCulto = (cultoId, tipo, cultos, checkins, ministerios) => {
  const culto = cultos.find((c) => c.id === cultoId);
  if (!culto) return;
  const usados = checkins.filter((ck) => ck.culto_id === cultoId && ck.status);

  if (!usados.length) {
    alert("Nenhum membro registrado neste culto.");
    return;
  }

  const titulo =
    tipo === "membros"
      ? "Membros que serviram no culto"
      : "Pessoas por ministério no culto";

  let linhas = "";

  if (tipo === "membros") {
    const porMembro = {};
    usados.forEach((ck) => (porMembro[ck.membro_id] = ck));
    const lista = Object.values(porMembro).sort((a, b) =>
      a.membro_nome.localeCompare(b.membro_nome, "pt-BR")
    );

    linhas = `<table style="width:100%;border-collapse:collapse;font-size:13px">
      <thead>
        <tr style="background:#E0F2FE;color:#0C4A6E">
          <th style="padding:8px;text-align:left;border:1px solid #ccc">Nome</th>
          <th style="padding:8px;text-align:left;border:1px solid #ccc">Ministério</th>
          <th style="padding:8px;text-align:left;border:1px solid #ccc">Status</th>
        </tr>
      </thead>
      <tbody>
        ${lista
          .map((ck) => {
            const minNome =
              ministerios.find((m) => m.id === ck.ministerio_id)?.nome ||
              "Sem ministério";
            const st =
              ck.status === "retirado" ? "Retirado (não devolvido)" : "Devolvido";
            return `<tr>
              <td style="padding:7px;border:1px solid #ddd">${ck.membro_nome}</td>
              <td style="padding:7px;border:1px solid #ddd">${minNome}</td>
              <td style="padding:7px;border:1px solid #ddd">${st}</td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>`;
  } else {
    const map = {};
    usados.forEach((ck) => {
      const minId = ck.ministerio_id;
      if (!map[minId]) {
        map[minId] = { minId, set: new Set() };
      }
      map[minId].set.add(ck.membro_id);
    });

    const lista = Object.values(map)
      .map((m) => ({
        minId: m.minId,
        qtd: m.set.size,
        nome:
          ministerios.find((mi) => mi.id === m.minId)?.nome ||
          "Sem ministério",
      }))
      .sort((a, b) => b.qtd - a.qtd);

    linhas = `<table style="width:100%;border-collapse:collapse;font-size:13px">
      <thead>
        <tr style="background:#E0F2FE;color:#0C4A6E">
          <th style="padding:8px;text-align:left;border:1px solid #ccc">Ministério</th>
          <th style="padding:8px;text-align:center;border:1px solid #ccc">Pessoas</th>
        </tr>
      </thead>
      <tbody>
        ${lista
          .map(
            (m) => `<tr>
            <td style="padding:7px;border:1px solid #ddd">${m.nome}</td>
            <td style="padding:7px;border:1px solid #ddd;text-align:center">${m.qtd}</td>
          </tr>`
          )
          .join("")}
      </tbody>
    </table>`;
  }

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
    <title>${titulo}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:32px;color:#111827}
      h1{font-size:20px;margin-bottom:4px}
      .sub{font-size:13px;color:#6b7280;margin-bottom:24px}
    </style>
    </head><body>
    <h1>Igreja INCC — ${titulo}</h1>
    <div class="sub">
      Culto: ${formatDate(culto.data)} — ${culto.turno}
    </div>
    ${linhas}
    <div style="margin-top:24px;font-size:11px;color:#9ca3af">
      Gerado em ${formatDate(hoje())}
    </div>
  </body></html>`;

  const win = window.open("", "_blank");
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 500);
};

export default function App() {
  const [tela, setTela] = useState("cultos");
  const [ministerios, setMinisterios] = useState([]);
  const [membros, setMembros] = useState([]);
  const [cultos, setCultos] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [cultoAtivo, setCultoAtivo] = useState(null);
  const [novoData, setNovoData] = useState(hoje());
  const [novoTurno, setNovoTurno] = useState("Manhã");
  const [busca, setBusca] = useState("");
  const [buscaMembros, setBuscaMembros] = useState("");
  const [relMes, setRelMes] = useState("");
  const [relTipo, setRelTipo] = useState("frequencia");
  const [subTelaRelatorios, setSubTelaRelatorios] = useState("mensal"); // "mensal" ou "culto"
  const [relCultoId, setRelCultoId] = useState("");
  const [relCultoTipo, setRelCultoTipo] = useState("membros"); // "membros" ou "ministerios"
  const [showNovoMembro, setShowNovoMembro] = useState(false);
  const [novoMembroNome, setNovoMembroNome] = useState("");
  const [novoMembroMin, setNovoMembroMin] = useState("");
  const [showNovoCulto, setShowNovoCulto] = useState(false);
  const [confirmEncerrar, setConfirmEncerrar] = useState(false);
  const [subTelaMembros, setSubTelaMembros] = useState("membros");
  const [showNovoMin, setShowNovoMin] = useState(false);
  const [novoMinNome, setNovoMinNome] = useState("");
  const [novoMinCor, setNovoMinCor] = useState(0);
  const [editandoMin, setEditandoMin] = useState(null);
  const [editMinNome, setEditMinNome] = useState("");
  const [editMinCor, setEditMinCor] = useState(0);
  const [confirmDelMin, setConfirmDelMin] = useState(null);
  const [confirmDelCulto, setConfirmDelCulto] = useState(null);
  const [editandoMembro, setEditandoMembro] = useState(null);
  const [editMembroNome, setEditMembroNome] = useState("");
  const [editMembroMin, setEditMembroMin] = useState("");
  const [editRecebeuSqueeze, setEditRecebeuSqueeze] = useState(false);
  const [editRecebeuCordao, setEditRecebeuCordao] = useState(false);
  const [editDataSqueeze, setEditDataSqueeze] = useState("");
  const [editDataCordao, setEditDataCordao] = useState("");
  const [editRecebeuCamisa, setEditRecebeuCamisa] = useState(false);
  const [editTamanhoCamisa, setEditTamanhoCamisa] = useState("");
  const [editDataCamisa, setEditDataCamisa] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [editandoComentarioCulto, setEditandoComentarioCulto] = useState(false);
  const [comentarioCultoTemp, setComentarioCultoTemp] = useState("");

  useEffect(() => { carregarDados(); }, []);

  useEffect(() => {
    if (!cultoAtivo) return;
    const canal = supabase
      .channel("checkins_rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "checkins" },
        () => carregarCheckins(cultoAtivo.id))
      .subscribe();
    return () => supabase.removeChannel(canal);
  }, [cultoAtivo]);

  const carregarDados = async () => {
    setCarregando(true);
    const [{ data: mn }, { data: mb }, { data: ct }] = await Promise.all([
      supabase.from("ministerios").select("*").order("created_at"),
      supabase.from("membros").select("*").order("nome"),
      supabase.from("cultos").select("*").order("data", { ascending: false }),
    ]);
    setMinisterios(mn || []);
    setMembros(mb || []);
    setCultos(ct || []);
    setCarregando(false);
  };

  const carregarCheckins = async (cultoId) => {
    const { data } = await supabase
      .from("checkins").select("*").eq("culto_id", cultoId);
    setCheckins(data || []);
  };

  const cor = (id) => {
    const min = ministerios.find((m) => m.id === id);
    return min ? CORES_DISPONIVEIS[min.cor] : CORES_DISPONIVEIS[7];
  };

  const todosMembros = () =>
    [...membros].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  const abrirCulto = async (culto) => {
    setCultoAtivo(culto);
    await carregarCheckins(culto.id);
    setBusca("");
    setTela("checkin");
  };

  const criarCulto = async () => {
    const { data, error } = await supabase.from("cultos")
      .insert({ data: novoData, turno: novoTurno, encerrado: false })
      .select().single();
    if (error) { alert("Erro ao criar culto."); return; }
    setCultos([data, ...cultos]);
    await abrirCulto(data);
    setShowNovoCulto(false);
  };

  const encerrarCulto = async () => {
    await supabase.from("cultos").update({ encerrado: true }).eq("id", cultoAtivo.id);
    const updated = { ...cultoAtivo, encerrado: true };
    setCultoAtivo(updated);
    setCultos(cultos.map((c) => c.id === updated.id ? updated : c));
    setConfirmEncerrar(false);
  };

  const reabrirCulto = async () => {
    if (!cultoAtivo) return;
    await supabase
      .from("cultos")
      .update({ encerrado: false })
      .eq("id", cultoAtivo.id);

    const updated = { ...cultoAtivo, encerrado: false };
    setCultoAtivo(updated);
    setCultos(cultos.map((c) => (c.id === updated.id ? updated : c)));
  };

  const salvarComentarioCulto = async () => {
    const texto = comentarioCultoTemp.trim();
    await supabase
      .from("cultos")
      .update({ comentario: texto || null })
      .eq("id", cultoAtivo.id);
    const updated = { ...cultoAtivo, comentario: texto || null };
    setCultoAtivo(updated);
    setCultos(cultos.map((c) => c.id === updated.id ? updated : c));
    setEditandoComentarioCulto(false);
    setComentarioCultoTemp("");
  };

  const excluirCulto = async (id) => {
    await supabase.from("checkins").delete().eq("culto_id", id);
    await supabase.from("cultos").delete().eq("id", id);
    setCultos(cultos.filter((c) => c.id !== id));
    if (cultoAtivo?.id === id) { setCultoAtivo(null); setCheckins([]); }
    setConfirmDelCulto(null);
  };

  const toggleStatus = async (membroId, membroNome, minId) => {
    if (!cultoAtivo || cultoAtivo.encerrado) return;
    const existing = checkins.find(
      (c) => c.culto_id === cultoAtivo.id && c.membro_id === membroId
    );
    if (!existing) {
      const { data } = await supabase.from("checkins")
        .insert({ culto_id: cultoAtivo.id, membro_id: membroId, membro_nome: membroNome, ministerio_id: minId, status: "retirado" })
        .select().single();
      setCheckins([...checkins, data]);
    } else if (existing.status === "retirado") {
      await supabase.from("checkins").update({ status: "devolvido" }).eq("id", existing.id);
      setCheckins(checkins.map((c) => c.id === existing.id ? { ...c, status: "devolvido" } : c));
    } else {
      await supabase.from("checkins").update({ status: "retirado" }).eq("id", existing.id);
      setCheckins(checkins.map((c) => c.id === existing.id ? { ...c, status: "retirado" } : c));
    }
  };

  const cancelarRetirada = async (membroId) => {
    if (!cultoAtivo || cultoAtivo.encerrado) return;
    const existing = checkins.find(
      (c) => c.culto_id === cultoAtivo.id && c.membro_id === membroId
    );
    if (!existing) return;
    await supabase.from("checkins").delete().eq("id", existing.id);
    setCheckins(checkins.filter((c) => c.id !== existing.id));
  };

  const adicionarMembro = async () => {
    if (!novoMembroNome.trim() || !novoMembroMin) return;
    const { data } = await supabase.from("membros")
      .insert({ nome: novoMembroNome.trim(), ministerio_id: novoMembroMin })
      .select().single();
    setMembros([...membros, data]);
    setNovoMembroNome("");
    setShowNovoMembro(false);
  };

  const removerMembro = async (id) => {
    await supabase.from("membros").delete().eq("id", id);
    setMembros(membros.filter((m) => m.id !== id));
  };

  const salvarEdicaoMembro = async () => {
    if (!editMembroNome.trim() || !editMembroMin) return;
    const payload = {
      nome: editMembroNome.trim(),
      ministerio_id: editMembroMin,
      recebeu_squeeze: editRecebeuSqueeze,
      recebeu_cordao: editRecebeuCordao,
      data_squeeze: editRecebeuSqueeze ? editDataSqueeze || hoje() : null,
      data_cordao: editRecebeuCordao ? editDataCordao || hoje() : null,
      recebeu_camisa: editRecebeuCamisa,
      tamanho_camisa: editRecebeuCamisa ? editTamanhoCamisa || null : null,
      data_camisa: editRecebeuCamisa ? editDataCamisa || hoje() : null,
    };
    await supabase.from("membros").update(payload).eq("id", editandoMembro);
    setMembros(membros.map((m) => m.id === editandoMembro ? { ...m, ...payload } : m));
    setEditandoMembro(null);
  };

  const registrarSqueeze = async (membro) => {
    if (membro.recebeu_squeeze) return;
    const d = hoje();
    await supabase.from("membros")
      .update({ recebeu_squeeze: true, data_squeeze: d }).eq("id", membro.id);
    setMembros(membros.map((m) =>
      m.id === membro.id ? { ...m, recebeu_squeeze: true, data_squeeze: d } : m));
  };

  const registrarCordao = async (membro) => {
    if (membro.recebeu_cordao) return;
    const d = hoje();
    await supabase.from("membros")
      .update({ recebeu_cordao: true, data_cordao: d }).eq("id", membro.id);
    setMembros(membros.map((m) =>
      m.id === membro.id ? { ...m, recebeu_cordao: true, data_cordao: d } : m));
  };

  const criarMinisterio = async () => {
    if (!novoMinNome.trim()) return;
    const { data } = await supabase.from("ministerios")
      .insert({ nome: novoMinNome.trim(), cor: novoMinCor }).select().single();
    setMinisterios([...ministerios, data]);
    setNovoMinNome("");
    setShowNovoMin(false);
  };

  const salvarEdicaoMin = async () => {
    if (!editMinNome.trim()) return;
    await supabase.from("ministerios")
      .update({ nome: editMinNome.trim(), cor: editMinCor }).eq("id", editandoMin);
    setMinisterios(ministerios.map((m) =>
      m.id === editandoMin ? { ...m, nome: editMinNome.trim(), cor: editMinCor } : m));
    setEditandoMin(null);
  };

  const deletarMinisterio = async (id) => {
    const temMembros = membros.some((m) => m.ministerio_id === id);
    if (temMembros) { setConfirmDelMin(id); return; }
    await supabase.from("ministerios").delete().eq("id", id);
    setMinisterios(ministerios.filter((m) => m.id !== id));
    setConfirmDelMin(null);
  };

  const checkinDoCulto = (membroId) =>
    checkins.find((c) => c.culto_id === cultoAtivo?.id && c.membro_id === membroId);

  const naoDevolvidos = () =>
    [...checkins]
      .filter((c) => c.culto_id === cultoAtivo?.id && c.status === "retirado")
      .sort((a, b) => a.membro_nome.localeCompare(b.membro_nome, "pt-BR"));

  const mesesDisponiveis = () =>
    [...new Set(cultos.map((c) => c.data.slice(0, 7)))].sort().reverse();

  const cultosFiltradosMes = (mes) =>
    cultos.filter((c) => c.data.startsWith(mes));

  const relFrequencia = (mes) => {
    const cs = cultosFiltradosMes(mes);
    const map = {};
    cs.forEach((culto) => {
      checkins.filter((ck) => ck.culto_id === culto.id).forEach((ck) => {
        if (!map[ck.membro_id]) {
          map[ck.membro_id] = {
            nome: ck.membro_nome,
            minId: ck.ministerio_id,
            minNome: ministerios.find((m) => m.id === ck.ministerio_id)?.nome || "",
            ocorrencias: [],
          };
        }
        map[ck.membro_id].ocorrencias.push({ data: culto.data, turno: culto.turno });
      });
    });
    return Object.values(map).sort((a, b) => b.ocorrencias.length - a.ocorrencias.length);
  };

  const relNaoDevolvidos = (mes) => {
    const cs = cultosFiltradosMes(mes);
    const lista = [];
    cs.forEach((culto) => {
      checkins
        .filter((ck) => ck.culto_id === culto.id && ck.status === "retirado")
        .forEach((ck) => {
          lista.push({
            nome: ck.membro_nome,
            minNome:
              ministerios.find((m) => m.id === ck.ministerio_id)?.nome ||
              "",
            data: culto.data,
            turno: culto.turno,
            comentarioCulto: culto.comentario || null,
          });
        });
    });
    return lista;
  };

  const relPorMinisterio = (mes) => {
    const cs = cultosFiltradosMes(mes);
    const map = {};
    cs.forEach((culto) => {
      checkins.filter((ck) => ck.culto_id === culto.id).forEach((ck) => {
        const minId = ck.ministerio_id;
        if (!map[minId]) {
          map[minId] = {
            minId,
            minNome: ministerios.find((m) => m.id === minId)?.nome || "Sem ministério",
            total: 0,
            membrosSet: new Set(),
          };
        }
        map[minId].total += 1;
        map[minId].membrosSet.add(ck.membro_id);
      });
    });
    return Object.values(map)
      .map((m) => ({ ...m, membrosCount: m.membrosSet.size }))
      .sort((a, b) => b.total - a.total);
  };

  const exportarPDF = (mes, tipo) => {
    const cs = cultosFiltradosMes(mes);
    if (["entregas_squeeze","entregas_cordao","entregas_camisa"].includes(tipo)) {
      let lista, campoData, titulo;
      if (tipo === "entregas_squeeze") {
        lista = membros.filter((m) => m.recebeu_squeeze);
        campoData = "data_squeeze";
        titulo = "Entregas de Squeeze";
      } else if (tipo === "entregas_cordao") {
        lista = membros.filter((m) => m.recebeu_cordao);
        campoData = "data_cordao";
        titulo = "Entregas de Cordão do Crachá";
      } else {
        lista = membros.filter((m) => m.recebeu_camisa);
        campoData = "data_camisa";
        titulo = "Entregas de Camiseta do Ministério";
      }
      if (!lista.length) { alert("Nenhuma entrega registrada ainda."); return; }
      const colunaExtra = tipo === "entregas_camisa"
        ? `<th style="padding:8px;text-align:left;border:1px solid #ccc">Tamanho</th>` : "";
      const linhasTabela = lista.map((m) => {
        const minNome = ministerios.find((min) => min.id === m.ministerio_id)?.nome || "—";
        const tdExtra = tipo === "entregas_camisa"
          ? `<td style="padding:7px;border:1px solid #ddd">${m.tamanho_camisa || "—"}</td>` : "";
        return `<tr>
          <td style="padding:7px;border:1px solid #ddd">${m.nome}</td>
          <td style="padding:7px;border:1px solid #ddd">${minNome}</td>
          ${tdExtra}
          <td style="padding:7px;border:1px solid #ddd">${m[campoData] ? formatDate(m[campoData]) : "—"}</td>
        </tr>`;
      }).join("");
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
        <title>Relatório INCC — ${titulo}</title>
        <style>body{font-family:Arial,sans-serif;padding:32px;color:#111827}
        h1{font-size:20px;margin-bottom:4px}
        .sub{font-size:13px;color:#6b7280;margin-bottom:24px}</style>
        </head><body>
        <h1>Igreja INCC — ${titulo}</h1>
        <div class="sub">Gerado em ${formatDate(hoje())} · ${lista.length} membro(s)</div>
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead><tr style="background:#E0F2FE;color:#0C4A6E">
            <th style="padding:8px;text-align:left;border:1px solid #ccc">Nome</th>
            <th style="padding:8px;text-align:left;border:1px solid #ccc">Ministério</th>
            ${colunaExtra}
            <th style="padding:8px;text-align:left;border:1px solid #ccc">Data da entrega</th>
          </tr></thead>
          <tbody>${linhasTabela}</tbody>
        </table>
        <div style="margin-top:24px;font-size:11px;color:#9ca3af">Gerado em ${formatDate(hoje())}</div>
        </body></html>`;
      const win = window.open("", "_blank");
      win.document.write(html); win.document.close(); win.focus();
      setTimeout(() => win.print(), 500);
      return;
    }
    const titulo =
      tipo === "frequencia" ? "Frequência por Membro" :
      tipo === "ministerios" ? "Membros por Ministério" :
      "Crachás não devolvidos";
    let linhas = "";
    if (tipo === "frequencia") {
      const dados = relFrequencia(mes);
      if (!dados.length) { alert("Sem dados para exportar."); return; }
      linhas = `<table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr style="background:#E0F2FE;color:#0C4A6E">
          <th style="padding:8px;text-align:left;border:1px solid #ccc">Nome</th>
          <th style="padding:8px;text-align:left;border:1px solid #ccc">Ministério</th>
          <th style="padding:8px;text-align:center;border:1px solid #ccc">Cultos</th>
          <th style="padding:8px;text-align:left;border:1px solid #ccc">Datas</th>
        </tr></thead>
        <tbody>${dados.map(({ nome, minNome, ocorrencias }) =>
          `<tr>
            <td style="padding:7px;border:1px solid #ddd">${nome}</td>
            <td style="padding:7px;border:1px solid #ddd">${minNome}</td>
            <td style="padding:7px;border:1px solid #ddd;text-align:center">${ocorrencias.length}</td>
            <td style="padding:7px;border:1px solid #ddd;font-size:11px;color:#4b5563">
              ${ocorrencias.map((o) => `${formatDate(o.data)} ${o.turno}`).join(", ") || "—"}
            </td>
          </tr>`).join("")}
        </tbody></table>`;
    } else if (tipo === "ministerios") {
      const dados = relPorMinisterio(mes);
      if (!dados.length) { alert("Sem dados para exportar."); return; }
      linhas = `<table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr style="background:#E0F2FE;color:#0C4A6E">
          <th style="padding:8px;text-align:left;border:1px solid #ccc">Ministério</th>
          <th style="padding:8px;text-align:center;border:1px solid #ccc">Total de registros</th>
          <th style="padding:8px;text-align:center;border:1px solid #ccc">Membros diferentes</th>
        </tr></thead>
        <tbody>${dados.map(({ minNome, total, membrosCount }) =>
          `<tr>
            <td style="padding:7px;border:1px solid #ddd">${minNome}</td>
            <td style="padding:7px;border:1px solid #ddd;text-align:center">${total}</td>
            <td style="padding:7px;border:1px solid #ddd;text-align:center">${membrosCount}</td>
          </tr>`).join("")}
        </tbody></table>`;
    } else {
      const dados = relNaoDevolvidos(mes);
      if (!dados.length) {
        alert("Nenhuma ocorrência no período.");
        return;
      }
      linhas = `<table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead>
          <tr style="background:#FEE2E2;color:#991b1b">
            <th style="padding:8px;text-align:left;border:1px solid #ccc">Nome</th>
            <th style="padding:8px;text-align:left;border:1px solid #ccc">Ministério</th>
            <th style="padding:8px;text-align:left;border:1px solid #ccc">Data</th>
            <th style="padding:8px;text-align:left;border:1px solid #ccc">Culto</th>
            <th style="padding:8px;text-align:left;border:1px solid #ccc">Comentário do culto</th>
          </tr>
        </thead>
        <tbody>
          ${dados
            .map(
              (o) => `
            <tr>
              <td style="padding:7px;border:1px solid #ddd">${o.nome}</td>
              <td style="padding:7px;border:1px solid #ddd">${o.minNome}</td>
              <td style="padding:7px;border:1px solid #ddd">${formatDate(
                o.data
              )}</td>
              <td style="padding:7px;border:1px solid #ddd">${o.turno}</td>
              <td style="padding:7px;border:1px solid #ddd;font-size:11px;color:#4b5563">
                ${o.comentarioCulto || "—"}
              </td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>`;
    }
        const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
      <title>Relatório INCC — ${titulo}</title>
      <style>body{font-family:Arial,sans-serif;padding:32px;color:#111827}
      h1{font-size:20px;margin-bottom:4px}
      .sub{font-size:13px;color:#6b7280;margin-bottom:24px}</style>
      </head><body>
      <h1>Igreja INCC — ${titulo}</h1>
      <div class="sub">Período: ${mesLabel(mes)} · ${cs.length} culto(s)</div>
      ${linhas}
      <div style="margin-top:24px;font-size:11px;color:#9ca3af">Gerado em ${formatDate(hoje())}</div>
      </body></html>`;
    const win = window.open("", "_blank");
    win.document.write(html); win.document.close(); win.focus();
    setTimeout(() => win.print(), 500);
  };

  const statusColor = (st) =>
    st === "retirado"
      ? { bg: C.warnBg, text: C.warnText }
      : { bg: C.successBg, text: C.successText };

  const statusLabel = (st) => st === "retirado" ? "Retirado" : "Devolvido";

  const mesesOpts = mesesDisponiveis();
  const mesSel = relMes || mesesOpts[0] || "";

  const s = {
    nav: { display: "flex", gap: 4, padding: "10px 0 0", borderBottom: `1px solid ${C.border}`, marginBottom: 16 },
    navBtn: (a) => ({
      padding: "8px 14px", fontSize: 13, borderRadius: "8px 8px 0 0",
      border: "1px solid", cursor: "pointer", fontWeight: a ? 600 : 400,
      background: a ? C.cardAlt : "transparent",
      borderColor: a ? C.border : "transparent",
      borderBottom: a ? `1px solid ${C.cardAlt}` : "none",
      color: a ? C.text : C.muted, marginBottom: a ? -1 : 0, whiteSpace: "nowrap",
    }),
    card: { background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: "14px 18px", marginBottom: 10 },
    badge: (bg, text) => ({ background: bg, color: text, fontSize: 11, padding: "3px 10px", borderRadius: 999, fontWeight: 600, whiteSpace: "nowrap" }),
    btn: { padding: "8px 16px", fontSize: 13, borderRadius: 999, border: `1px solid ${C.btnBorder}`, background: "transparent", cursor: "pointer", color: C.text, whiteSpace: "nowrap" },
    btnPrimary: { padding: "8px 16px", fontSize: 13, borderRadius: 999, border: `1px solid ${C.primaryBorder}`, background: C.primaryBg, cursor: "pointer", color: C.primaryText, fontWeight: 600, whiteSpace: "nowrap" },
    input: { padding: "8px 12px", fontSize: 13, borderRadius: 999, border: `1px solid ${C.inputBorder}`, background: C.input, color: C.text, width: "100%", boxSizing: "border-box" },
    label: { fontSize: 11, color: C.muted, marginBottom: 4, display: "block", textTransform: "uppercase", letterSpacing: 0.5 },
    subTab: (a) => ({ padding: "6px 14px", fontSize: 13, borderRadius: 999, border: "1px solid", cursor: "pointer", fontWeight: a ? 600 : 400, background: a ? C.cardAlt : "transparent", borderColor: a ? C.border : "transparent", color: a ? C.text : C.muted }),
  };

  const ColorPicker = ({ value, onChange }) => (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
      {CORES_DISPONIVEIS.map((c, i) => (
        <div key={i} onClick={() => onChange(i)} style={{ width: 30, height: 30, borderRadius: 8, background: c.bg, border: value === i ? `2px solid ${c.border}` : `1px solid ${C.border}`, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {value === i && <div style={{ width: 10, height: 10, borderRadius: "50%", background: c.border }} />}
        </div>
      ))}
    </div>
  );

  if (carregando) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: C.bg, color: C.muted, fontFamily: "system-ui, sans-serif" }}>
        Carregando dados...
      </div>
    );
  }
    return (
    <div
      style={{
        maxWidth: 720,
        margin: "0 auto",
        padding: "0 16px 32px",
        fontFamily:
          "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        color: C.text,
        background: C.bg,
        minHeight: "100vh",
      }}
    >
      {/* CABEÇALHO */}
      <div
        style={{
          padding: "18px 0 10px",
          borderBottom: `1px solid ${C.border}`,
        }}
      >
        <div
          style={{
            fontSize: 11,
            color: C.faint,
            letterSpacing: 1.4,
            textTransform: "uppercase",
          }}
        >
          Igreja INCC
        </div>
        <div
          style={{
            fontSize: 22,
            fontWeight: 600,
            color: C.text,
            marginTop: 2,
          }}
        >
          Controle de Crachás
        </div>
      </div>

      {/* MENU TOPO */}
      <nav style={s.nav}>
        {[
          ["cultos", "Cultos"],
          ["checkin", "Check-in"],
          ["membros", "Membros"],
          ["relatorios", "Relatórios"],
        ].map(([id, label]) => (
          <button
            key={id}
            style={s.navBtn(tela === id)}
            onClick={() => setTela(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* CULTOS */}
      {tela === "cultos" && (
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <span style={{ fontSize: 16, fontWeight: 600 }}>Cultos</span>
            <button
              style={s.btnPrimary}
              onClick={() => setShowNovoCulto(true)}
            >
              + Novo culto
            </button>
          </div>

          {showNovoCulto && (
            <div
              style={{
                ...s.card,
                borderColor: C.primaryBorder,
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  marginBottom: 10,
                }}
              >
                Novo culto
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                  marginBottom: 12,
                }}
              >
                <div>
                  <label style={s.label}>Data</label>
                  <input
                    type="date"
                    value={novoData}
                    onChange={(e) => setNovoData(e.target.value)}
                    style={s.input}
                  />
                </div>
                <div>
                  <label style={s.label}>Turno</label>
                  <select
                    value={novoTurno}
                    onChange={(e) => setNovoTurno(e.target.value)}
                    style={s.input}
                  >
                    {TURNOS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button style={s.btnPrimary} onClick={criarCulto}>
                  Criar culto
                </button>
                <button
                  style={s.btn}
                  onClick={() => setShowNovoCulto(false)}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {cultos.length === 0 ? (
            <div
              style={{
                color: C.muted,
                fontSize: 14,
                textAlign: "center",
                padding: "2rem 0",
              }}
            >
              Nenhum culto cadastrado ainda.
            </div>
          ) : (
            cultos.map((c) => {
              const cksCulto = checkins.filter((ck) => ck.culto_id === c.id);
              const retirados = cksCulto.filter(
                (ck) => ck.status === "retirado"
              ).length;
              const devolvidos = cksCulto.filter(
                (ck) => ck.status === "devolvido"
              ).length;

              return (
                <div key={c.id} style={s.card}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 14,
                        }}
                      >
                        {formatDate(c.data)} — {c.turno}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: C.muted,
                          marginTop: 2,
                        }}
                      >
                        {retirados + devolvidos} registros · {devolvidos}{" "}
                        devolvidos · {retirados} em uso
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        alignItems: "center",
                      }}
                    >
                      <span
                        style={s.badge(
                          c.encerrado ? C.successBg : C.warnBg,
                          c.encerrado ? C.successText : C.warnText
                        )}
                      >
                        {c.encerrado ? "Encerrado" : "Em andamento"}
                      </span>
                      <button
                        style={{
                          ...s.btn,
                          fontSize: 12,
                          padding: "4px 10px",
                        }}
                        onClick={() => abrirCulto(c)}
                      >
                        Abrir
                      </button>
                      <button
                        style={{
                          ...s.btn,
                          fontSize: 12,
                          padding: "4px 10px",
                          color: C.dangerText,
                          borderColor: C.dangerBorder,
                        }}
                        onClick={() => setConfirmDelCulto(c.id)}
                      >
                        Excluir
                      </button>
                    </div>
                  </div>

                  {confirmDelCulto === c.id && (
                    <div
                      style={{
                        marginTop: 10,
                        padding: "10px 12px",
                        background: C.dangerBg,
                        borderRadius: 12,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 13,
                          color: C.dangerText,
                          marginBottom: 8,
                        }}
                      >
                        Excluir o culto de {formatDate(c.data)} — {c.turno}?{" "}
                        Todos os registros de crachá serão apagados.
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          style={{
                            ...s.btn,
                            color: C.dangerText,
                            borderColor: C.dangerBorder,
                            fontSize: 12,
                            padding: "4px 12px",
                          }}
                          onClick={() => excluirCulto(c.id)}
                        >
                          Confirmar exclusão
                        </button>
                        <button
                          style={{
                            ...s.btn,
                            fontSize: 12,
                            padding: "4px 12px",
                          }}
                          onClick={() => setConfirmDelCulto(null)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  )}
                  {c.comentario && (
                  <div
                    style={{
                      marginTop: 8,
                      paddingTop: 8,
                      borderTop: `1px solid ${C.border}`,
                      fontSize: 12,
                      color: C.muted,
                      lineHeight: 1.5,
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 600,
                        color: C.faint,
                        textTransform: "uppercase",
                        letterSpacing: 0.5,
                        fontSize: 11,
                        marginRight: 6,
                      }}
                    >
                      Comentário:
                    </span>
                    {c.comentario}
                  </div>
                )} 
                </div>
              );
            })
          )}
        </div>
      )}

      {/* CHECK-IN */}
      {tela === "checkin" && (
        <div>
          {!cultoAtivo ? (
            <div
              style={{
                color: C.muted,
                fontSize: 14,
                textAlign: "center",
                padding: "2rem 0",
              }}
            >
              <div style={{ marginBottom: 12 }}>
                Nenhum culto selecionado no momento.
              </div>
              <button
                style={s.btnPrimary}
                onClick={() => setTela("cultos")}
              >
                Escolher um culto
              </button>
            </div>
          ) : (
            <>
              <div
  style={{
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  }}
>
  <div>
    <div
      style={{
        fontSize: 16,
        fontWeight: 600,
      }}
    >
      {formatDate(cultoAtivo.data)} — {cultoAtivo.turno}
    </div>
    <div
      style={{
        fontSize: 13,
        color: C.muted,
      }}
    >
      {cultoAtivo.encerrado
        ? "Culto encerrado. Você pode reabrir para ajustar registros, se necessário."
        : "Toque no nome do membro para registrar retirada ou devolução do crachá."}
    </div>
  </div>

  {cultoAtivo.encerrado ? (
    <button
      style={{
        ...s.btn,
        borderColor: C.primaryBorder,
        color: C.primaryText,
      }}
      onClick={reabrirCulto}
    >
      Reabrir culto
    </button>
  ) : (
    <button
      style={{
        ...s.btn,
        borderColor: C.dangerBorder,
        color: C.dangerText,
      }}
      onClick={() => setConfirmEncerrar(true)}
    >
      Encerrar culto
    </button>
  )}
</div>
              {confirmEncerrar && (
                <div
                  style={{
                    ...s.card,
                    borderColor: C.dangerBorder,
                    marginBottom: 12,
                  }}
                >
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      marginBottom: 6,
                    }}
                  >
                    Encerrar culto agora?
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      color: C.muted,
                      marginBottom: 10,
                    }}
                  >
                    {naoDevolvidos().length} crachá(s) ainda constam como em
                    uso.
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      style={{
                        ...s.btn,
                        borderColor: C.dangerBorder,
                        color: C.dangerText,
                      }}
                      onClick={encerrarCulto}
                    >
                      Encerrar mesmo assim
                    </button>
                    <button
                      style={s.btn}
                      onClick={() => setConfirmEncerrar(false)}
                    >
                      Voltar
                    </button>
                  </div>
                </div>
              )}

              {/* COMENTÁRIO DO CULTO */}
              <div
                style={{
                  ...s.card,
                  borderColor: editandoComentarioCulto
                    ? C.primaryBorder
                    : C.border,
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: editandoComentarioCulto || cultoAtivo.comentario ? 8 : 0,
                  }}
                >
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: C.muted,
                      textTransform: "uppercase",
                      letterSpacing: 0.5,
                    }}
                  >
                    Comentário do culto
                  </span>
                  {!cultoAtivo.encerrado && (
                    <button
                      style={{
                        ...s.btn,
                        fontSize: 11,
                        padding: "3px 10px",
                      }}
                      onClick={() => {
                        setEditandoComentarioCulto(true);
                        setComentarioCultoTemp(cultoAtivo.comentario || "");
                      }}
                    >
                      {cultoAtivo.comentario ? "Editar" : "Adicionar"}
                    </button>
                  )}
                </div>
                {editandoComentarioCulto ? (
                  <>
                    <textarea
                      rows={3}
                      placeholder="Descreva intercorrências ou observações sobre este culto..."
                      style={{
                        ...s.input,
                        borderRadius: 10,
                        resize: "vertical",
                        fontSize: 13,
                        marginBottom: 8,
                      }}
                      value={comentarioCultoTemp}
                      onChange={(e) =>
                        setComentarioCultoTemp(e.target.value)
                      }
                    />
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        style={s.btnPrimary}
                        onClick={salvarComentarioCulto}
                      >
                        Salvar
                      </button>
                      <button
                        style={s.btn}
                        onClick={() => {
                          setEditandoComentarioCulto(false);
                          setComentarioCultoTemp("");
                        }}
                      >
                        Cancelar
                      </button>
                    </div>
                  </>
                ) : cultoAtivo.comentario ? (
                  <div
                    style={{
                      fontSize: 13,
                      color: C.text,
                      lineHeight: 1.6,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {cultoAtivo.comentario}
                  </div>
                ) : (
                  <div
                    style={{
                      fontSize: 12,
                      color: C.faint,
                    }}
                  >
                    Nenhum comentário registrado para este culto.
                  </div>
                )}
              </div>
 
               <div
                style={{
                  position: "relative",
                  marginBottom: 12,
                }}
              >
                <input
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar membro pelo nome..."
                  style={{ ...s.input, paddingLeft: 32 }}
                />
                <span
                  style={{
                    position: "absolute",
                    left: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    fontSize: 14,
                    color: C.faint,
                  }}
                >
                  🔍
                </span>
              </div>
 
{!busca && naoDevolvidos().length > 0 && (
  <div
    style={{
      background: C.dangerBg,
      border: `1px solid ${C.dangerBorder}`,
      borderRadius: 16,
      padding: "12px 14px",
      marginBottom: 12,
    }}
  >
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: C.dangerText,
                      marginBottom: 8,
                    }}
                  >
                    {naoDevolvidos().length} crachá(s) ainda não devolvido(s)
                  </div>
                  {naoDevolvidos().map((ck) => {
                    const c = cor(ck.ministerio_id);
                    return (
                      <div
                        key={ck.id}
                        onClick={() => {
                          if (!cultoAtivo.encerrado)
                            toggleStatus(
                              ck.membro_id,
                              ck.membro_nome,
                              ck.ministerio_id
                            );
                        }}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "6px 0",
                          borderTop: `1px solid ${C.dangerBorder}`,
                          cursor: cultoAtivo.encerrado
                            ? "default"
                            : "pointer",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <div
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 999,
                              background: c.bg,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 11,
                              fontWeight: 600,
                              color: c.text,
                            }}
                          >
                            {initials(ck.membro_nome)}
                          </div>
                          <span
                            style={{
                              fontSize: 13,
                              color: C.dangerText,
                            }}
                          >
                            {ck.membro_nome}
                          </span>
                        </div>
                        <span
                          style={{
                            fontSize: 11,
                            color: "#111827",
                            background: "#f6f0d8",
                            padding: "3px 10px",
                            borderRadius: 999,
                            fontWeight: 600,
                          }}
                        >
                          {
                            ministerios.find(
                              (m) => m.id === ck.ministerio_id
                            )?.nome
                          }
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {todosMembros()
  .filter((m) => !busca || normalize(m.nome).includes(normalize(busca)))
  .map((membro) => {
                  const ck = checkinDoCulto(membro.id);
                  const c = cor(membro.ministerio_id);
                  const minNome =
                    ministerios.find(
                      (m) => m.id === membro.ministerio_id
                    )?.nome || "";
                  return (
                    <div
                      key={membro.id}
                      style={{ ...s.card, marginBottom: 8 }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            flex: 1,
                            cursor: cultoAtivo.encerrado
                              ? "default"
                              : "pointer",
                          }}
                          onClick={() => {
                            if (cultoAtivo.encerrado) return;
                            toggleStatus(
                              membro.id,
                              membro.nome,
                              membro.ministerio_id
                            );
                            setBusca("");
                          }}
                        >
                          <div
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 999,
                              background: c.bg,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 12,
                              fontWeight: 600,
                              color: c.text,
                            }}
                          >
                            {initials(membro.nome)}
                          </div>
                          <div>
                            <div
                              style={{
                                fontSize: 14,
                                fontWeight: 600,
                                color: C.text,
                              }}
                            >
                              {membro.nome}
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: C.muted,
                              }}
                            >
                              {minNome}
                            </div>
                          </div>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          {ck && (
                            <span
                              style={s.badge(
                                statusColor(ck.status).bg,
                                statusColor(ck.status).text
                              )}
                            >
                              {statusLabel(ck.status)}
                            </span>
                          )}
                          {ck &&
                            ck.status === "retirado" &&
                            !cultoAtivo.encerrado && (
                              <button
                                style={{
                                  ...s.btn,
                                  fontSize: 11,
                                  padding: "3px 10px",
                                  color: C.dangerText,
                                  borderColor: C.dangerBorder,
                                }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  cancelarRetirada(membro.id);
                                }}
                              >
                                Cancelar retirada
                              </button>
                            )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </>
          )}
        </div>
      )}
            {/* MEMBROS */}
      {tela === "membros" && (
        <div>
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <button
              style={s.subTab(subTelaMembros === "membros")}
              onClick={() => setSubTelaMembros("membros")}
            >
              Membros
            </button>
            <button
              style={s.subTab(subTelaMembros === "ministerios")}
              onClick={() => setSubTelaMembros("ministerios")}
            >
              Ministérios
            </button>
          </div>

          {/* LISTA DE MEMBROS */}
          {subTelaMembros === "membros" && (
            <>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <span style={{ fontSize: 16, fontWeight: 600 }}>
                  {membros.length} membro(s)
                </span>
                <button
                  style={s.btnPrimary}
                  onClick={() => setShowNovoMembro(true)}
                >
                  + Novo membro
                </button>
              </div>

              {showNovoMembro && (
                <div
                  style={{
                    ...s.card,
                    borderColor: C.primaryBorder,
                    marginBottom: 14,
                  }}
                >
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      marginBottom: 10,
                    }}
                  >
                    Novo membro
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <label style={s.label}>Nome</label>
                    <input
                      value={novoMembroNome}
                      onChange={(e) => setNovoMembroNome(e.target.value)}
                      placeholder="Nome completo"
                      style={s.input}
                    />
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <label style={s.label}>Ministério</label>
                    <select
                      value={novoMembroMin}
                      onChange={(e) => setNovoMembroMin(e.target.value)}
                      style={s.input}
                    >
                      <option value="">Selecionar ministério</option>
                      {ministerios.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button style={s.btnPrimary} onClick={adicionarMembro}>
                      Cadastrar
                    </button>
                    <button
                      style={s.btn}
                      onClick={() => setShowNovoMembro(false)}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              <input
                placeholder="Buscar membro..."
                value={buscaMembros}
                onChange={(e) => setBuscaMembros(e.target.value)}
                style={{ ...s.input, marginBottom: 10 }}
              />

{todosMembros()
  .filter(
    (m) => !buscaMembros || normalize(m.nome).includes(normalize(buscaMembros))
  )
  .map((m) => {
                  const c = cor(m.ministerio_id);
                  const minNome =
                    ministerios.find(
                      (min) => min.id === m.ministerio_id
                    )?.nome || "";
                  return (
                    <div key={m.id} style={s.card}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <div
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 999,
                              background: c.bg,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 12,
                              fontWeight: 600,
                              color: c.text,
                            }}
                          >
                            {initials(m.nome)}
                          </div>
                          <div>
                            <div
                              style={{
                                fontSize: 14,
                                fontWeight: 600,
                                color: C.text,
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                              }}
                            >
                              {m.nome}
                              {m.recebeu_cordao && (
                                <span
                                  title="Cordão entregue"
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 700,
                                    background: C.primaryBg,
                                    color: C.primaryText,
                                    border: `1px solid ${C.primaryBorder}`,
                                    borderRadius: 4,
                                    padding: "1px 5px",
                                    lineHeight: 1.4,
                                  }}
                                >
                                  C
                                </span>
                              )}
                              {m.recebeu_squeeze && (
                                <span
                                  title="Squeeze entregue"
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 700,
                                    background: C.successBg,
                                    color: C.successText,
                                    border: `1px solid #166534`,
                                    borderRadius: 4,
                                    padding: "1px 5px",
                                    lineHeight: 1.4,
                                  }}
                                >
                                  S
                                </span>
                              )}
                              {m.recebeu_camisa && (
                                <span
                                  title="Camiseta entregue"
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 700,
                                    background: C.warnBg,
                                    color: C.warnText,
                                    border: `1px solid #92400e`,
                                    borderRadius: 4,
                                    padding: "1px 5px",
                                    lineHeight: 1.4,
                                  }}
                                >
                                  CM
                                </span>
                              )}
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: C.muted,
                              }}
                            >
                              {minNome}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            style={{
                              ...s.btn,
                              fontSize: 12,
                              padding: "4px 10px",
                            }}
                            onClick={() => {
                              setEditandoMembro(m.id);
                              setEditMembroNome(m.nome);
                              setEditMembroMin(m.ministerio_id);
                              setEditRecebeuSqueeze(
                                m.recebeu_squeeze || false
                              );
                              setEditRecebeuCordao(
                                m.recebeu_cordao || false
                              );
                              setEditDataSqueeze(m.data_squeeze || "");
                              setEditDataCordao(m.data_cordao || "");
                              setEditRecebeuCamisa(
                                m.recebeu_camisa || false
                              );
                              setEditTamanhoCamisa(
                                m.tamanho_camisa || ""
                              );
                              setEditDataCamisa(m.data_camisa || "");
                            }}
                          >
                            Editar
                          </button>
                          <button
                            style={{
                              ...s.btn,
                              fontSize: 12,
                              padding: "4px 10px",
                              color: C.dangerText,
                              borderColor: C.dangerBorder,
                            }}
                            onClick={() => removerMembro(m.id)}
                          >
                            Remover
                          </button>
                        </div>
                      </div>

                      {/* Edição inline do membro */}
                      {editandoMembro === m.id && (
                        <div
                          style={{
                            marginTop: 12,
                            paddingTop: 12,
                            borderTop: `1px solid ${C.border}`,
                          }}
                        >
                          <div style={{ marginBottom: 10 }}>
                            <label style={s.label}>Nome</label>
                            <input
                              value={editMembroNome}
                              onChange={(e) =>
                                setEditMembroNome(e.target.value)
                              }
                              style={s.input}
                            />
                          </div>
                          <div style={{ marginBottom: 10 }}>
                            <label style={s.label}>Ministério</label>
                            <select
                              value={editMembroMin}
                              onChange={(e) =>
                                setEditMembroMin(e.target.value)
                              }
                              style={s.input}
                            >
                              {ministerios.map((min) => (
                                <option key={min.id} value={min.id}>
                                  {min.nome}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(auto-fit, minmax(160px, 1fr))",
                              gap: 10,
                              marginBottom: 10,
                            }}
                          >
                            {/* Squeeze */}
                            <div>
                              <label style={s.label}>Squeeze</label>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 8,
                                }}
                              >
<input
  type="checkbox"
  checked={editRecebeuSqueeze}
  onChange={(e) => {
    const checked = e.target.checked;
    setEditRecebeuSqueeze(checked);
    if (checked && !editDataSqueeze) {
      setEditDataSqueeze(hoje());
    }
    if (!checked) {
      setEditDataSqueeze("");
    }
  }}
/>
                                <span style={{ fontSize: 13 }}>
                                  Entregue
                                </span>
                              </div>
                              {editRecebeuSqueeze && (
                                <div style={{ marginTop: 6 }}>
                                  <label style={s.label}>
                                    Data da entrega
                                  </label>
                                  <input
                                    type="date"
                                    value={editDataSqueeze || ""}
                                    onChange={(e) =>
                                      setEditDataSqueeze(e.target.value)
                                    }
                                    style={s.input}
                                  />
                                </div>
                              )}
                            </div>

                            {/* Cordão */}
                            <div>
                              <label style={s.label}>
                                Cordão do crachá
                              </label>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 8,
                                }}
                              >
<input
  type="checkbox"
  checked={editRecebeuCordao}
  onChange={(e) => {
    const checked = e.target.checked;
    setEditRecebeuCordao(checked);
    if (checked && !editDataCordao) {
      setEditDataCordao(hoje());
    }
    if (!checked) {
      setEditDataCordao("");
    }
  }}
/>
                                <span style={{ fontSize: 13 }}>
                                  Entregue
                                </span>
                              </div>
                              {editRecebeuCordao && (
                                <div style={{ marginTop: 6 }}>
                                  <label style={s.label}>
                                    Data da entrega
                                  </label>
                                  <input
                                    type="date"
                                    value={editDataCordao || ""}
                                    onChange={(e) =>
                                      setEditDataCordao(e.target.value)
                                    }
                                    style={s.input}
                                  />
                                </div>
                              )}
                            </div>

                            {/* Camiseta */}
                            <div>
                              <label style={s.label}>
                                Camiseta do ministério
                              </label>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 8,
                                }}
                              >
<input
  type="checkbox"
  checked={editRecebeuCamisa}
  onChange={(e) => {
    const checked = e.target.checked;
    setEditRecebeuCamisa(checked);
    if (checked && !editDataCamisa) {
      setEditDataCamisa(hoje());
    }
    if (!checked) {
      setEditDataCamisa("");
      setEditTamanhoCamisa("");
    }
  }}
/>
                                <span style={{ fontSize: 13 }}>
                                  Recebeu
                                </span>
                              </div>
                              {editRecebeuCamisa && (
                                <>
                                  <div style={{ marginTop: 6 }}>
                                    <label style={s.label}>
                                      Tamanho
                                    </label>
                                    <select
                                      value={editTamanhoCamisa}
                                      onChange={(e) =>
                                        setEditTamanhoCamisa(
                                          e.target.value
                                        )
                                      }
                                      style={s.input}
                                    >
                                      <option value="">
                                        Selecione
                                      </option>
                                      {TAMANHOS.map((t) => (
                                        <option key={t} value={t}>
                                          {t}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div style={{ marginTop: 6 }}>
                                    <label style={s.label}>
                                      Data da entrega
                                    </label>
                                    <input
                                      type="date"
                                      value={editDataCamisa || ""}
                                      onChange={(e) =>
                                        setEditDataCamisa(
                                          e.target.value
                                        )
                                      }
                                      style={s.input}
                                    />
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          <div style={{ display: "flex", gap: 8 }}>
                            <button
                              style={s.btnPrimary}
                              onClick={salvarEdicaoMembro}
                            >
                              Salvar alterações
                            </button>
                            <button
                              style={s.btn}
                              onClick={() => setEditandoMembro(null)}
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Infos fora da edição */}
                      {editandoMembro !== m.id && (
                        <div
                          style={{
                            display: "flex",
                            gap: 8,
                            flexWrap: "wrap",
                            marginTop: 8,
                          }}
                        >
                          <button
                            style={{
                              ...s.btn,
                              fontSize: 11,
                              padding: "4px 10px",
                              background: m.recebeu_squeeze
                                ? C.successBg
                                : "transparent",
                              borderColor: m.recebeu_squeeze
                                ? C.successBg
                                : C.btnBorder,
                              color: m.recebeu_squeeze
                                ? C.successText
                                : C.muted,
                              cursor: m.recebeu_squeeze
                                ? "default"
                                : "pointer",
                            }}
                            onClick={() => registrarSqueeze(m)}
                          >
                            {m.recebeu_squeeze
                              ? "Squeeze entregue"
                              : "Squeeze"}
                          </button>
                          {m.data_squeeze && (
                            <span
                              style={{
                                fontSize: 11,
                                color: C.muted,
                                alignSelf: "center",
                              }}
                            >
                              em {formatDate(m.data_squeeze)}
                            </span>
                          )}

                          <button
                            style={{
                              ...s.btn,
                              fontSize: 11,
                              padding: "4px 10px",
                              background: m.recebeu_cordao
                                ? C.primaryBg
                                : "transparent",
                              borderColor: m.recebeu_cordao
                                ? C.primaryBorder
                                : C.btnBorder,
                              color: m.recebeu_cordao
                                ? C.primaryText
                                : C.muted,
                              cursor: m.recebeu_cordao
                                ? "default"
                                : "pointer",
                            }}
                            onClick={() => registrarCordao(m)}
                          >
                            {m.recebeu_cordao
                              ? "Cordão entregue"
                              : "Cordão"}
                          </button>
                          {m.data_cordao && (
                            <span
                              style={{
                                fontSize: 11,
                                color: C.muted,
                                alignSelf: "center",
                              }}
                            >
                              em {formatDate(m.data_cordao)}
                            </span>
                          )}

                          {m.recebeu_camisa && (
                            <span
                              style={{
                                fontSize: 11,
                                color: C.muted,
                                alignSelf: "center",
                              }}
                            >
                              Camiseta entregue
                              {m.tamanho_camisa
                                ? ` (${m.tamanho_camisa})`
                                : ""}
                              {m.data_camisa
                                ? ` em ${formatDate(m.data_camisa)}`
                                : ""}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </>
          )}

          {/* MINISTÉRIOS */}
          {subTelaMembros === "ministerios" && (
            <>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <span style={{ fontSize: 16, fontWeight: 600 }}>
                  Ministérios
                </span>
                <button
                  style={s.btnPrimary}
                  onClick={() => setShowNovoMin(true)}
                >
                  + Novo ministério
                </button>
              </div>

              {showNovoMin && (
                <div
                  style={{
                    ...s.card,
                    borderColor: C.primaryBorder,
                    marginBottom: 14,
                  }}
                >
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      marginBottom: 10,
                    }}
                  >
                    Novo ministério
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <label style={s.label}>Nome</label>
                    <input
                      value={novoMinNome}
                      onChange={(e) => setNovoMinNome(e.target.value)}
                      placeholder="Ex: Recepção"
                      style={s.input}
                    />
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <label style={s.label}>Cor do crachá</label>
                    <ColorPicker
                      value={novoMinCor}
                      onChange={setNovoMinCor}
                    />
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button style={s.btnPrimary} onClick={criarMinisterio}>
                      Criar
                    </button>
                    <button
                      style={s.btn}
                      onClick={() => setShowNovoMin(false)}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {ministerios.map((min) => {
                const c = CORES_DISPONIVEIS[min.cor];
                const editando = editandoMin === min.id;
                const qtdMembros = membros.filter(
                  (m) => m.ministerio_id === min.id
                ).length;

                return (
                  <div key={min.id} style={s.card}>
                    {editando ? (
                      <>
                        <div style={{ marginBottom: 10 }}>
                          <label style={s.label}>Nome</label>
                          <input
                            value={editMinNome}
                            onChange={(e) =>
                              setEditMinNome(e.target.value)
                            }
                            style={s.input}
                          />
                        </div>
                        <div style={{ marginBottom: 12 }}>
                          <label style={s.label}>Cor</label>
                          <ColorPicker
                            value={editMinCor}
                            onChange={setEditMinCor}
                          />
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button
                            style={s.btnPrimary}
                            onClick={salvarEdicaoMin}
                          >
                            Salvar
                          </button>
                          <button
                            style={s.btn}
                            onClick={() => setEditandoMin(null)}
                          >
                            Cancelar
                          </button>
                        </div>
                      </>
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <div
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 10,
                              background: c.bg,
                              border: `1px solid ${c.border}`,
                            }}
                          />
                          <div>
                            <div
                              style={{
                                fontSize: 14,
                                fontWeight: 600,
                                color: C.text,
                              }}
                            >
                              {min.nome}
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: C.muted,
                              }}
                            >
                              {qtdMembros} membro(s) · {c.nome}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            style={{
                              ...s.btn,
                              fontSize: 12,
                              padding: "4px 10px",
                            }}
                            onClick={() => {
                              setEditandoMin(min.id);
                              setEditMinNome(min.nome);
                              setEditMinCor(min.cor);
                            }}
                          >
                            Editar
                          </button>
                          <button
                            style={{
                              ...s.btn,
                              fontSize: 12,
                              padding: "4px 10px",
                              color: C.dangerText,
                              borderColor: C.dangerBorder,
                            }}
                            onClick={() => setConfirmDelMin(min.id)}
                          >
                            Excluir
                          </button>
                        </div>
                      </div>
                    )}

                    {confirmDelMin === min.id && (
                      <div
                        style={{
                          marginTop: 10,
                          padding: "10px 12px",
                          background: C.dangerBg,
                          borderRadius: 12,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 13,
                            color: C.dangerText,
                            marginBottom: 8,
                          }}
                        >
                          {qtdMembros > 0
                            ? `Não é possível excluir o ministério "${min.nome}" porque há ${qtdMembros} membro(s) vinculado(s). Remova ou transfira esses membros antes de excluir.`
                            : `Confirmar exclusão do ministério "${min.nome}"?`}
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                          {qtdMembros === 0 && (
                            <button
                              style={{
                                ...s.btn,
                                fontSize: 12,
                                padding: "4px 12px",
                                color: C.dangerText,
                                borderColor: C.dangerBorder,
                              }}
                              onClick={() => deletarMinisterio(min.id)}
                            >
                              Confirmar exclusão
                            </button>
                          )}
                          <button
                            style={{
                              ...s.btn,
                              fontSize: 12,
                              padding: "4px 12px",
                            }}
                            onClick={() => setConfirmDelMin(null)}
                          >
                            {qtdMembros > 0 ? "Entendi" : "Cancelar"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}

      {/* RELATÓRIOS */}

      {/* RELATÓRIOS */}
      {tela === "relatorios" && (
        <div>
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>
            Relatórios
          </div>

          {/* Sub‑abas: Por mês / Por culto */}
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <button
              style={s.subTab(subTelaRelatorios === "mensal")}
              onClick={() => setSubTelaRelatorios("mensal")}
            >
              Por mês
            </button>
            <button
              style={s.subTab(subTelaRelatorios === "culto")}
              onClick={() => setSubTelaRelatorios("culto")}
            >
              Por culto
            </button>
          </div>

          {subTelaRelatorios === "mensal" ? (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    relTipo.startsWith("entregas") || mesesOpts.length === 0
                      ? "1fr"
                      : "1fr 1fr",
                  gap: 10,
                  marginBottom: 16,
                }}
              >
                {mesesOpts.length > 0 &&
                  !relTipo.startsWith("entregas") && (
                    <div>
                      <label style={s.label}>Período</label>
                      <select
                        value={mesSel}
                        onChange={(e) => setRelMes(e.target.value)}
                        style={s.input}
                      >
                        {mesesOpts.map((m) => (
                          <option key={m} value={m}>
                            {mesLabel(m)}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                <div>
                  <label style={s.label}>Tipo de relatório</label>
                  <select
                    value={relTipo}
                    onChange={(e) => setRelTipo(e.target.value)}
                    style={s.input}
                  >
                    <option value="frequencia">Frequência por membro</option>
                    <option value="ministerios">Membros por ministério</option>
                    <option value="naodevolvidos">Crachás não devolvidos</option>
                    <option value="entregas_squeeze">Entregas de Squeeze</option>
                    <option value="entregas_cordao">
                      Entregas de cordão do crachá
                    </option>
                    <option value="entregas_camisa">
                      Entregas de camisetas do ministério
                    </option>
                  </select>
                </div>
              </div>

              {/* RELATÓRIOS DE ENTREGAS */}
              {relTipo.startsWith("entregas") ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "flex-end",
                      marginBottom: 12,
                    }}
                  >
                    <button
                      style={s.btnPrimary}
                      onClick={() => exportarPDF("", relTipo)}
                    >
                      ⬇ Exportar PDF
                    </button>
                  </div>

                  {(() => {
                    const membrosSqueeze = membros.filter(
                      (m) => m.recebeu_squeeze
                    );
                    const membrosCordao = membros.filter(
                      (m) => m.recebeu_cordao
                    );
                    const membrosCamisa = membros.filter(
                      (m) => m.recebeu_camisa
                    );

                    if (relTipo === "entregas_squeeze") {
                      if (!membrosSqueeze.length) {
                        return (
                          <div
                            style={{
                              color: C.muted,
                              fontSize: 14,
                              textAlign: "center",
                              padding: "1.5rem 0",
                            }}
                          >
                            Nenhuma entrega de squeeze registrada ainda.
                          </div>
                        );
                      }
                      return (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 12,
                          }}
                        >
                          <div style={s.card}>
                            <div
                              style={{
                                fontSize: 14,
                                fontWeight: 600,
                                marginBottom: 8,
                                color: C.successText,
                              }}
                            >
                              Squeeze entregue ({membrosSqueeze.length})
                            </div>
                            {membrosSqueeze.map((m) => {
                              const c = cor(m.ministerio_id);
                              const minNome =
                                ministerios.find(
                                  (min) => min.id === m.ministerio_id
                                )?.nome || "";
                              return (
                                <div
                                  key={m.id}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    padding: "4px 0",
                                    borderTop: `1px solid ${C.border}`,
                                  }}
                                >
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 8,
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: 26,
                                        height: 26,
                                        borderRadius: 999,
                                        background: c.bg,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: 11,
                                        fontWeight: 600,
                                        color: c.text,
                                      }}
                                    >
                                      {initials(m.nome)}
                                    </div>
                                    <div>
                                      <div
                                        style={{
                                          fontSize: 13,
                                          color: C.text,
                                        }}
                                      >
                                        {m.nome}
                                      </div>
                                      <div
                                        style={{
                                          fontSize: 11,
                                          color: C.muted,
                                        }}
                                      >
                                        {minNome}
                                      </div>
                                    </div>
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 11,
                                      color: C.muted,
                                    }}
                                  >
                                    {m.data_squeeze
                                      ? `Entregue em ${formatDate(
                                          m.data_squeeze
                                        )}`
                                      : ""}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    if (relTipo === "entregas_cordao") {
                      if (!membrosCordao.length) {
                        return (
                          <div
                            style={{
                              color: C.muted,
                              fontSize: 14,
                              textAlign: "center",
                              padding: "1.5rem 0",
                            }}
                          >
                            Nenhuma entrega de cordão registrada ainda.
                          </div>
                        );
                      }
                      return (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 12,
                          }}
                        >
                          <div style={s.card}>
                            <div
                              style={{
                                fontSize: 14,
                                fontWeight: 600,
                                marginBottom: 8,
                                color: C.primaryText,
                              }}
                            >
                              Cordão do crachá entregue (
                              {membrosCordao.length})
                            </div>
                            {membrosCordao.map((m) => {
                              const c = cor(m.ministerio_id);
                              const minNome =
                                ministerios.find(
                                  (min) => min.id === m.ministerio_id
                                )?.nome || "";
                              return (
                                <div
                                  key={m.id}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    padding: "4px 0",
                                    borderTop: `1px solid ${C.border}`,
                                  }}
                                >
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 8,
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: 26,
                                        height: 26,
                                        borderRadius: 999,
                                        background: c.bg,
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: 11,
                                        fontWeight: 600,
                                        color: c.text,
                                      }}
                                    >
                                      {initials(m.nome)}
                                    </div>
                                    <div>
                                      <div
                                        style={{
                                          fontSize: 13,
                                          color: C.text,
                                        }}
                                      >
                                        {m.nome}
                                      </div>
                                      <div
                                        style={{
                                          fontSize: 11,
                                          color: C.muted,
                                        }}
                                      >
                                        {minNome}
                                      </div>
                                    </div>
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 11,
                                      color: C.muted,
                                    }}
                                  >
                                    {m.data_cordao
                                      ? `Entregue em ${formatDate(
                                          m.data_cordao
                                        )}`
                                      : ""}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    }

                    // relTipo === "entregas_camisa"
                    if (!membrosCamisa.length) {
                      return (
                        <div
                          style={{
                            color: C.muted,
                            fontSize: 14,
                            textAlign: "center",
                            padding: "1.5rem 0",
                          }}
                        >
                          Nenhuma entrega de camiseta registrada ainda.
                        </div>
                      );
                    }
                    return (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 12,
                        }}
                      >
                        <div style={s.card}>
                          <div
                            style={{
                              fontSize: 14,
                              fontWeight: 600,
                              marginBottom: 8,
                              color: C.primaryText,
                            }}
                          >
                            Camiseta do ministério entregue (
                            {membrosCamisa.length})
                          </div>
                          {membrosCamisa.map((m) => {
                            const c = cor(m.ministerio_id);
                            const minNome =
                              ministerios.find(
                                (min) => min.id === m.ministerio_id
                              )?.nome || "";
                            return (
                              <div
                                key={m.id}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  padding: "4px 0",
                                  borderTop: `1px solid ${C.border}`,
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                  }}
                                >
                                  <div
                                    style={{
                                      width: 26,
                                      height: 26,
                                      borderRadius: 999,
                                      background: c.bg,
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      fontSize: 11,
                                      fontWeight: 600,
                                      color: c.text,
                                    }}
                                  >
                                    {initials(m.nome)}
                                  </div>
                                  <div>
                                    <div
                                      style={{
                                        fontSize: 13,
                                        color: C.text,
                                      }}
                                    >
                                      {m.nome}
                                    </div>
                                    <div
                                      style={{
                                        fontSize: 11,
                                        color: C.muted,
                                      }}
                                    >
                                      {minNome}
                                      {m.tamanho_camisa &&
                                        ` · ${m.tamanho_camisa}`}
                                    </div>
                                  </div>
                                </div>
                                <div
                                  style={{
                                    fontSize: 11,
                                    color: C.muted,
                                  }}
                                >
                                  {m.data_camisa
                                    ? `Entregue em ${formatDate(
                                        m.data_camisa
                                      )}`
                                    : ""}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </>
              ) : mesesOpts.length === 0 ? (
                <div
                  style={{
                    color: C.muted,
                    fontSize: 14,
                    textAlign: "center",
                    padding: "2rem 0",
                  }}
                >
                  Nenhum culto registrado ainda.
                </div>
              ) : (
                <>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 12,
                    }}
                  >
                    <div style={{ fontSize: 13, color: C.muted }}>
                      {cultosFiltradosMes(mesSel).length} culto(s) em{" "}
                      {mesLabel(mesSel)}
                    </div>
                    <button
                      style={s.btnPrimary}
                      onClick={() => exportarPDF(mesSel, relTipo)}
                    >
                      ⬇ Exportar PDF
                    </button>
                  </div>

                  {relTipo === "frequencia" &&
                    relFrequencia(mesSel).map(
                      ({ nome, minNome, minId, ocorrencias }) => {
                        const c = cor(minId);
                        return (
                          <div key={nome} style={s.card}>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "flex-start",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 10,
                                }}
                              >
                                <div
                                  style={{
                                    width: 32,
                                    height: 32,
                                    borderRadius: 999,
                                    background: c.bg,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: 12,
                                    fontWeight: 600,
                                    color: c.text,
                                  }}
                                >
                                  {initials(nome)}
                                </div>
                                <div>
                                  <div
                                    style={{
                                      fontSize: 13,
                                      fontWeight: 600,
                                      color: C.text,
                                    }}
                                  >
                                    {nome}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 11,
                                      color: C.muted,
                                    }}
                                  >
                                    {minNome}
                                  </div>
                                </div>
                              </div>
                              <span
                                style={s.badge(C.primaryBg, C.primaryText)}
                              >
                                {ocorrencias.length} culto(s)
                              </span>
                            </div>
                            {ocorrencias.length > 0 && (
                              <div
                                style={{
                                  marginTop: 8,
                                  display: "flex",
                                  flexWrap: "wrap",
                                  gap: 4,
                                }}
                              >
                                {ocorrencias.map((o, i) => (
                                  <span
                                    key={i}
                                    style={{
                                      ...s.badge("#020617", C.muted),
                                      fontSize: 11,
                                    }}
                                  >
                                    {formatDate(o.data)} {o.turno}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      }
                    )}

                  {relTipo === "naodevolvidos" &&
                    (() => {
                      const lista = relNaoDevolvidos(mesSel);
                      return lista.length === 0 ? (
                        <div
                          style={{
                            color: C.muted,
                            fontSize: 14,
                            textAlign: "center",
                            padding: "1.5rem 0",
                          }}
                        >
                          Nenhuma ocorrência no período.
                        </div>
                      ) : (
                        lista.map((o, i) => (
                          <div
                            key={i}
                            style={{
                              ...s.card,
                              borderLeft: `3px solid ${C.dangerBorder}`,
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                              }}
                            >
                              <div>
                                <div
                                  style={{
                                    fontSize: 13,
                                    fontWeight: 600,
                                    color: C.text,
                                  }}
                                >
                                  {o.nome}
                                </div>
                                <div
                                  style={{
                                    fontSize: 11,
                                    color: C.muted,
                                  }}
                                >
                                  {o.minNome} · {formatDate(o.data)}{" "}
                                  {o.turno}
                                </div>
                              </div>
                              <span
                                style={s.badge(C.dangerBg, C.dangerText)}
                              >
                                Não devolvido
                              </span>
                            </div>

                            {o.comentarioCulto && (
                              <div
                                style={{
                                  marginTop: 6,
                                  paddingTop: 6,
                                  borderTop: `1px solid ${C.border}`,
                                  fontSize: 11,
                                  color: C.muted,
                                }}
                              >
                                <span
                                  style={{
                                    fontWeight: 600,
                                    textTransform: "uppercase",
                                    letterSpacing: 0.5,
                                    fontSize: 10,
                                    marginRight: 4,
                                  }}
                                >
                                  Comentário do culto:
                                </span>
                                {o.comentarioCulto}
                              </div>
                            )}
                          </div>
                        ))
                      );
                    })()}

                  {relTipo === "ministerios" &&
                    relPorMinisterio(mesSel).map(
                      ({ minId, minNome, total, membrosCount }) => {
                        const c = cor(minId);
                        return (
                          <div key={minId} style={s.card}>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 10,
                                }}
                              >
                                <div
                                  style={{
                                    width: 28,
                                    height: 28,
                                    borderRadius: 999,
                                    background: c.bg,
                                    border: `1px solid ${c.border}`,
                                  }}
                                />
                                <div>
                                  <div
                                    style={{
                                      fontSize: 13,
                                      fontWeight: 600,
                                      color: C.text,
                                    }}
                                  >
                                    {minNome}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 11,
                                      color: C.muted,
                                    }}
                                  >
                                    {membrosCount} membro(s) diferente(s)
                                  </div>
                                </div>
                              </div>
                              <span
                                style={s.badge(C.primaryBg, C.primaryText)}
                              >
                                {total} registro(s)
                              </span>
                            </div>
                          </div>
                        );
                      }
                    )}
                </>
              )}
            </>
          ) : (
            /* RELATÓRIOS POR CULTO */
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "2fr 1fr",
                  gap: 10,
                  marginBottom: 16,
                }}
              >
                <div>
                  <label style={s.label}>Culto</label>
                  <select
                    value={relCultoId}
                    onChange={(e) => setRelCultoId(e.target.value)}
                    style={s.input}
                  >
                    <option value="">Selecione um culto</option>
                    {cultos.map((c) => (
                      <option key={c.id} value={c.id}>
                        {formatDate(c.data)} — {c.turno}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={s.label}>Tipo de relatório</label>
                  <select
                    value={relCultoTipo}
                    onChange={(e) => setRelCultoTipo(e.target.value)}
                    style={s.input}
                  >
                    <option value="membros">Membros que serviram</option>
                    <option value="ministerios">Pessoas por ministério</option>
                  </select>
                </div>
              </div>

              {relCultoId && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginBottom: 12,
                  }}
                >
                  <button
                    style={s.btnPrimary}
                    onClick={() =>
                      exportarPDFPorCulto(
                        relCultoId,
                        relCultoTipo,
                        cultos,
                        checkins,
                        ministerios
                      )
                    }
                  >
                    ⬇ Exportar PDF
                  </button>
                </div>
              )}

              {!relCultoId ? (
                <div
                  style={{
                    color: C.muted,
                    fontSize: 14,
                    textAlign: "center",
                    padding: "1.5rem 0",
                  }}
                >
                  Selecione um culto para visualizar.
                </div>
              ) : relCultoTipo === "membros" ? (
                <RelatorioPorCultoMembros
                  culto={cultos.find((c) => c.id === relCultoId)}
                  checkins={checkins.filter(
                    (ck) => ck.culto_id === relCultoId
                  )}
                  ministerios={ministerios}
                  cor={cor}
                />
              ) : (
                <RelatorioPorCultoMinisterios
                  culto={cultos.find((c) => c.id === relCultoId)}
                  checkins={checkins.filter(
                    (ck) => ck.culto_id === relCultoId
                  )}
                  ministerios={ministerios}
                  cor={cor}
                />
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}