import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import axios from 'axios'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import Login from './Login'
import Register from './Register'

const CORES = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d']

function Dashboard({ setToken }) {
  const [ativosCarteira, setAtivosCarteira] = useState([])
  const [mercado, setMercado] = useState([])
  const [usuario, setUsuario] = useState('')
  const [patrimonio, setPatrimonio] = useState(0)
  const [loading, setLoading] = useState(true)
  const [dadosGrafico, setDadosGrafico] = useState([])

  // --- ESTADOS DO MODAL ---
  const [modalAberto, setModalAberto] = useState(false)
  const [ativoSelecionado, setAtivoSelecionado] = useState(null)
  const [qtdInput, setQtdInput] = useState(1)
  const [modoModal, setModoModal] = useState('ADD') 

  const [tickerManual, setTickerManual] = useState('')

  const tokenSalvo = localStorage.getItem('token_fii')
  const config = { headers: { Authorization: `Bearer ${tokenSalvo}` } }

  const carregarDados = () => {
    setLoading(true)
    axios.get('http://127.0.0.1:5000/dashboard', config)
    .then(res => {
      setAtivosCarteira(res.data.ativos)
      setUsuario(res.data.usuario)
      setPatrimonio(res.data.total_patrimonio)
      
      // Lógica do Gráfico
      const agrupado = {}
      res.data.ativos.forEach(ativo => {
        const setor = ativo.setor || 'Outros'
        if (!agrupado[setor]) agrupado[setor] = 0
        agrupado[setor] += ativo.valor_total
      })
      const listaGrafico = Object.keys(agrupado).map(key => ({
        name: key, value: agrupado[key]
      }))
      setDadosGrafico(listaGrafico)
      
      setLoading(false)
    })
    .catch(err => {
      console.error(err)
      setLoading(false)
    })

    axios.get('http://127.0.0.1:5000/mercado')
    .then(res => setMercado(res.data))
    .catch(err => console.error(err))
  }

  useEffect(() => { carregarDados() }, [])

  const abrirModal = (ticker, modo = 'ADD') => {
    if (!ticker) return alert("Digite um código válido!")
    setAtivoSelecionado(ticker)
    setModoModal(modo)
    setQtdInput(1)
    setModalAberto(true)
  }

  const fecharModal = () => {
    setModalAberto(false)
    setAtivoSelecionado(null)
  }

  const confirmarAcao = async () => {
    if (qtdInput < 1) return alert("Digite uma quantidade válida!")
    const quantidadeFinal = modoModal === 'REMOVE' ? -qtdInput : qtdInput

    try {
      await axios.post('http://127.0.0.1:5000/adicionar_ativo', 
        { ticker: ativoSelecionado, quantity: quantidadeFinal }, 
        config
      )
      fecharModal()
      setTickerManual('')
      carregarDados()
    } catch (error) {
      alert('Erro ao atualizar carteira.')
    }
  }

  const handleLogout = () => {
    setToken(null)
    localStorage.removeItem('token_fii')
  }

  return (
    <div style={{ padding: '40px', fontFamily: '"Segoe UI", Roboto, Helvetica, Arial, sans-serif', maxWidth: '1200px', margin: '0 auto', backgroundColor: '#f9f9f9', minHeight: '100vh' }}>
      
      {modalAberto && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '15px', boxShadow: '0 5px 30px rgba(0,0,0,0.3)', width: '350px', textAlign: 'center', animation: 'fadeIn 0.3s' }}>
            <h2 style={{ marginTop: 0, color: modoModal === 'ADD' ? '#28a745' : '#dc3545' }}>
              {modoModal === 'ADD' ? 'Comprar' : 'Vender'} {ativoSelecionado}
            </h2>
            <p style={{ color: '#666' }}>Quantas cotas?</p>
            <input type="number" min="1" value={qtdInput} onChange={(e) => setQtdInput(e.target.value)} style={{ width: '80%', padding: '15px', fontSize: '1.2em', textAlign: 'center', border: '2px solid #ddd', borderRadius: '8px', marginBottom: '20px', outline: 'none' }} />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button onClick={fecharModal} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', cursor: 'pointer', backgroundColor: '#e0e0e0', fontWeight: 'bold' }}>Cancelar</button>
              <button onClick={confirmarAcao} style={{ padding: '10px 20px', borderRadius: '8px', border: 'none', cursor: 'pointer', backgroundColor: modoModal === 'ADD' ? '#28a745' : '#dc3545', color: 'white', fontWeight: 'bold' }}>Confirmar</button>
            </div>
          </div>
        </div>
      )}

      {/* CABEÇALHO */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px', backgroundColor: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
        <div>
          <h1 style={{ margin: 0, color: '#333' }}>Olá, {usuario} 👋</h1>
          <p style={{ margin: '5px 0 0 0', color: '#666' }}>Patrimônio Total: <strong style={{ color: '#28a745', fontSize: '1.2em' }}>R$ {patrimonio}</strong></p>
        </div>
        <button onClick={handleLogout} style={{ padding: '10px 20px', backgroundColor: '#ff4d4d', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' }}>Sair</button>
      </div>

      <div style={{ display: 'flex', gap: '30px', flexWrap: 'wrap' }}>
        
        {/* COLUNA 1: MINHA CARTEIRA + GRÁFICO */}
        <div style={{ flex: 2, minWidth: '300px' }}>
          
          {ativosCarteira.length > 0 && (
            <div style={{ backgroundColor: 'white', borderRadius: '10px', padding: '20px', marginBottom: '20px', boxShadow: '0 2px 15px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-around', flexWrap: 'wrap' }}>
              <div style={{ width: '250px', height: '250px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={dadosGrafico} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                      {dadosGrafico.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CORES[index % CORES.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `R$ ${value.toFixed(2)}`} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ textAlign: 'left', padding: '10px' }}>
                <h3 style={{ margin: '0 0 10px 0', color: '#555' }}>Distribuição</h3>
                <p style={{ fontSize: '0.9em', color: '#777' }}>Veja onde seu dinheiro está alocado.</p>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
            <h2 style={{ margin: 0, color: '#0056b3' }}>💰 Minha Carteira</h2>
          </div>

          {loading ? <p>Carregando...</p> : (
            <div style={{ backgroundColor: 'white', borderRadius: '10px', overflow: 'hidden', boxShadow: '0 2px 15px rgba(0,0,0,0.05)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f8f9fa', color: '#555', textAlign: 'left', borderBottom: '2px solid #eee' }}>
                    <th style={{ padding: '15px' }}>Ativo</th>
                    <th style={{ padding: '15px' }}>Qtd.</th>
                    <th style={{ padding: '15px' }}>Total</th>
                    <th style={{ padding: '15px' }}>Nº Mágico ✨</th> {/* <-- ELE VOLTOU! */}
                    <th style={{ padding: '15px' }}>Setor</th>
                  </tr>
                </thead>
                <tbody>
                  {ativosCarteira.length > 0 ? ativosCarteira.map((ativo, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '15px', fontWeight: 'bold' }}>{ativo.ticker}</td>
                      <td style={{ padding: '15px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <button onClick={() => abrirModal(ativo.ticker, 'REMOVE')} style={{ width: '24px', height: '24px', borderRadius: '50%', border: '1px solid #dc3545', color: '#dc3545', backgroundColor: 'white', cursor: 'pointer' }}>-</button>
                        <span style={{ fontWeight: 'bold', minWidth: '30px', textAlign: 'center' }}>{ativo.quantidade}</span>
                        <button onClick={() => abrirModal(ativo.ticker, 'ADD')} style={{ width: '24px', height: '24px', borderRadius: '50%', border: '1px solid #28a745', color: '#28a745', backgroundColor: 'white', cursor: 'pointer' }}>+</button>
                      </td>
                      <td style={{ padding: '15px', fontWeight: 'bold' }}>R$ {ativo.valor_total}</td>
                      
                      {/* COLUNA NÚMERO MÁGICO REINSERIDA */}
                      <td style={{ padding: '15px' }}>
                         {ativo.numero_magico > 0 ? (
                           <span style={{ backgroundColor: '#f3e5f5', color: '#7b1fa2', padding: '4px 8px', borderRadius: '4px', fontSize: '0.9em', fontWeight: 'bold' }}>
                             {ativo.numero_magico}
                           </span>
                         ) : '-'}
                      </td>

                      <td style={{ padding: '15px', fontSize: '0.9em', color: '#666' }}>{ativo.setor}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan="5" style={{ padding: '30px', textAlign: 'center', color: '#999' }}>Sua carteira está vazia.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* COLUNA 2: MERCADO */}
        <div style={{ flex: 1, minWidth: '300px' }}>
          <h2 style={{ color: '#e67e22', marginBottom: '15px', marginTop: 0 }}>🛒 Mercado</h2>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
            <input type="text" placeholder="Outro FII (ex: VGIR11)" value={tickerManual} onChange={(e) => setTickerManual(e.target.value.toUpperCase())} style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #ccc', outline: 'none' }} />
            <button onClick={() => abrirModal(tickerManual, 'ADD')} style={{ padding: '0 20px', borderRadius: '8px', border: 'none', backgroundColor: '#333', color: 'white', fontWeight: 'bold', cursor: 'pointer' }}>+</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {mercado.map((fii, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px', borderRadius: '10px', backgroundColor: 'white', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                <div>
                  <div style={{ fontWeight: 'bold', fontSize: '1.1em', color: '#333' }}>{fii.ticker}</div>
                  <div style={{ fontSize: '0.8em', color: '#888' }}>{fii.nome}</div>
                </div>
                <button onClick={() => abrirModal(fii.ticker, 'ADD')} style={{ width: '35px', height: '35px', borderRadius: '50%', border: 'none', backgroundColor: '#e6f4ea', color: '#1e8e3e', fontSize: '1.4em', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('token_fii'))
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={!token ? <Login setToken={setToken} /> : <Navigate to="/dashboard" />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={token ? <Dashboard setToken={setToken} /> : <Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  )
}
export default App