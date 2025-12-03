import os
import yfinance as yf
from flask import Flask, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from flask_bcrypt import Bcrypt
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity

app = Flask(__name__)
CORS(app)

app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = 'super-secreto-mudeme' 

db = SQLAlchemy(app)
bcrypt = Bcrypt(app)
jwt = JWTManager(app)

# --- MODELOS ---
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    assets = db.relationship('Asset', backref='owner', lazy=True)

class Asset(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    ticker = db.Column(db.String(10), nullable=False)
    quantity = db.Column(db.Integer, default=1)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

# --- CLASSIFICAÇÃO DETALHADA ---
CATEGORIAS_BR = {
    # --- PAPEL (CRIs) ---
    "MXRF11": "Papel", "CPTS11": "Papel", "KNCR11": "Papel", "IRDM11": "Papel",
    "RECR11": "Papel", "VGHF11": "Papel", "VGIR11": "Papel", "CVBI11": "Papel",
    "MCCI11": "Papel", "KNIP11": "Papel", "HGCR11": "Papel", "RBRR11": "Papel",
    "KNSC11": "Papel", "RBRY11": "Papel", "HABT11": "Papel", "VCRI11": "Papel",
    "PORD11": "Papel", "URPR11": "Papel (High Yield)", "DEVA11": "Papel (High Yield)",
    "HCTR11": "Papel (High Yield)", "VSLH11": "Papel (High Yield)", "TORD11": "Papel (High Yield)",

    # --- TIJOLO (Logística) ---
    "HGLG11": "Logística", "BTLG11": "Logística", "XPLG11": "Logística",
    "VILG11": "Logística", "BRCO11": "Logística", "LVBI11": "Logística",
    "GGRC11": "Logística", "RBRL11": "Logística", "GALG11": "Logística",
    "BMLC11": "Logística", "TRBL11": "Logística", "ALZR11": "Logística/Híbrido",

    # --- TIJOLO (Shopping) ---
    "XPML11": "Shopping", "VISC11": "Shopping", "HGBS11": "Shopping",
    "MALL11": "Shopping", "HSML11": "Shopping", "CPSH11": "Shopping",
    "GSFI11": "Shopping",

    # --- TIJOLO (Lajes Corporativas) ---
    "PVBI11": "Lajes Corporativas", "HGRE11": "Lajes Corporativas",
    "JSRE11": "Lajes Corporativas", "BRCR11": "Lajes Corporativas",
    "RCRB11": "Lajes Corporativas", "TEPP11": "Lajes Corporativas",
    "VINO11": "Lajes Corporativas", "RECT11": "Lajes Corporativas",
    "KNRI11": "Híbrido (Lajes/Log)", # KNRI é famoso por ter os dois

    # --- TIJOLO (Renda Urbana / Varejo) ---
    "HGRU11": "Renda Urbana", "TRXF11": "Renda Urbana", "RBVA11": "Renda Urbana",
    "MAXR11": "Renda Urbana", 

    # --- FUNDO DE FUNDOS (FoF) ---
    "BCFF11": "FoF", "KFOF11": "FoF", "SNFF11": "FoF",
    "CPFF11": "FoF", "RBRF11": "FoF", "XPSF11": "FoF",
    "MGFF11": "FoF", "HFOF11": "FoF",

    # --- FIAGRO (Agronegócio) ---
    "VGIA11": "Fiagro", "KNCA11": "Fiagro", "SNAG11": "Fiagro",
    "RURA11": "Fiagro", "FGAA11": "Fiagro", "XPCA11": "Fiagro",
    "RZAG11": "Fiagro", "CPTR11": "Fiagro", "EGAF11": "Fiagro",

    # --- OUTROS/HÍBRIDOS ---
    "TGAR11": "Desenvolvimento", "RBRP11": "Híbrido", "MFII11": "Desenvolvimento",
    "HAAK11": "Híbrido", "OUJP11": "Papel"
}

MERCADO_FIIS = [
    {"ticker": "MXRF11", "nome": "Maxi Renda", "setor": "Papel"},
    {"ticker": "HGLG11", "nome": "CSHG Logística", "setor": "Logística"},
    {"ticker": "XPML11", "nome": "XP Malls", "setor": "Shopping"},
    {"ticker": "KNRI11", "nome": "Kinea Renda", "setor": "Híbrido"},
    {"ticker": "PVBI11", "nome": "VBI Prime", "setor": "Lajes Corporativas"},
    {"ticker": "HGRU11", "nome": "CSHG Renda Urbana", "setor": "Renda Urbana"},
    {"ticker": "VGIA11", "nome": "Valora Fiagro", "setor": "Fiagro"},
    {"ticker": "BCFF11", "nome": "BTG Fundo de Fundos", "setor": "FoF"},
    {"ticker": "TGAR11", "nome": "TG Ativo Real", "setor": "Desenvolvimento"},
    {"ticker": "BTLG11", "nome": "BTG Logística", "setor": "Logística"}
]

# --- FUNÇÃO DE DADOS ---
def obter_dados_fii(ticker):
    try:
        ativo = yf.Ticker(f"{ticker}.SA")
        preco_atual = ativo.fast_info.last_price
        
        if not preco_atual:
             history = ativo.history(period="1d")
             if not history.empty: preco_atual = history['Close'].iloc[-1]
             else: return None

        # Tenta pegar a categoria brasileira
        setor = CATEGORIAS_BR.get(ticker, None)
        
        # Se não tiver na lista, usa o padrão do Yahoo
        if not setor:
            info = ativo.info
            setor_gringo = info.get('sector', 'Outros')
            if setor_gringo == "Real Estate": setor = "Imobiliário (Geral)"
            elif setor_gringo == "Financial Services": setor = "Papel (Geral)"
            else: setor = "Outros"

        historico = ativo.history(period="1y")
        div_yield = 0
        numero_magico = 0
        
        if not historico.empty:
             dividends = ativo.dividends
             yield_12m = dividends.last("12m").sum() if not dividends.empty else 0
             div_yield = (yield_12m / preco_atual) * 100 if preco_atual else 0
             
             rendimento_mensal_medio = yield_12m / 12
             if rendimento_mensal_medio > 0:
                 numero_magico = int(preco_atual / rendimento_mensal_medio) + 1

        return {
            "ticker": ticker,
            "preco": round(preco_atual, 2),
            "dy": round(div_yield, 2),
            "numero_magico": numero_magico,
            "setor": setor
        }
    except Exception as e:
        print(f"Erro ao buscar {ticker}: {e}")
        return None

# --- ROTAS ---
@app.route('/')
def home(): return jsonify({"mensagem": "API Online!"})

@app.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    if User.query.filter((User.username == data['username']) | (User.email == data['email'])).first():
        return jsonify({"msg": "Usuário já existe"}), 400
    hashed_password = bcrypt.generate_password_hash(data['password']).decode('utf-8')
    new_user = User(username=data['username'], email=data['email'], password=hashed_password)
    db.session.add(new_user)
    db.session.commit()
    return jsonify({"msg": "Criado com sucesso"}), 201

@app.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    user = User.query.filter_by(username=data.get('username')).first()
    if user and bcrypt.check_password_hash(user.password, data.get('password')):
        access_token = create_access_token(identity=str(user.id))
        return jsonify(access_token=access_token), 200
    return jsonify({"msg": "Credenciais inválidas"}), 401

@app.route('/mercado', methods=['GET'])
def listar_mercado():
    return jsonify(MERCADO_FIIS)

@app.route('/adicionar_ativo', methods=['POST'])
@jwt_required()
def adicionar_ativo():
    current_user_id = get_jwt_identity()
    data = request.get_json()
    
    if not data or not data.get('ticker'): return jsonify({"msg": "Ticker é obrigatório"}), 400

    novo_ticker = data.get('ticker').upper()
    try: quantidade = int(data.get('quantity', 1))
    except: quantidade = 1
    
    existente = Asset.query.filter_by(user_id=current_user_id, ticker=novo_ticker).first()
    
    if existente:
        nova_quantidade = existente.quantity + quantidade
        if nova_quantidade <= 0:
            db.session.delete(existente)
            msg = f"{novo_ticker} removido!"
        else:
            existente.quantity = nova_quantidade
            msg = f"Saldo de {novo_ticker} atualizado!"
    else:
        if quantidade < 0: return jsonify({"msg": "Você não tem esse ativo!"}), 400
        novo_ativo = Asset(ticker=novo_ticker, quantity=quantidade, user_id=current_user_id)
        db.session.add(novo_ativo)
        msg = f"{novo_ticker} adicionado!"
        
    db.session.commit()
    return jsonify({"msg": msg}), 201

@app.route('/dashboard', methods=['GET'])
@jwt_required()
def dashboard():
    current_user_id = get_jwt_identity()
    user = User.query.get(current_user_id)
    ativos_db = Asset.query.filter_by(user_id=current_user_id).all()
    
    dados_atualizados = []
    total_patrimonio = 0
    
    for ativo_banco in ativos_db:
        dados_mercado = obter_dados_fii(ativo_banco.ticker)
        if dados_mercado:
            valor_total = dados_mercado['preco'] * ativo_banco.quantity
            total_patrimonio += valor_total
            dados_completos = {
                **dados_mercado, 
                "quantidade": ativo_banco.quantity,
                "valor_total": round(valor_total, 2)
            }
            dados_atualizados.append(dados_completos)
            
    return jsonify({
        "usuario": user.username,
        "ativos": dados_atualizados,
        "total_patrimonio": round(total_patrimonio, 2)
    })

if __name__ == '__main__':
    with app.app_context():
        try: db.create_all()
        except: pass
    app.run(debug=True, host='0.0.0.0')