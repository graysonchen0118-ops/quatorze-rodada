// Fotos reais do Unsplash, escolhidas para o futebol brasileiro e a rotina de quem joga na Loteca.
export const FOTOS = {
  grama: "photo-1795092014335-eb0cd0575dd1",
  estadio: "photo-1566068992000-fb5cad15aaf6",
  maracana: "photo-1705240444001-3f36f8f0e7ab",
  torcida: "photo-1717233517685-4c3b567adf83",
  bola: "photo-1660926655800-3d11219f390d",
  volante: "photo-1764106813759-9ef7bf42a0af",
  analise: "photo-1784334312040-5b3d4cf78b88",
  celular: "photo-1676270891810-7da36dd02c85",
  varzea: "photo-1723606123702-a0813cbd3b65",
};

export const foto = (id: string, w: number, h: number) => `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&q=80&auto=format`;
