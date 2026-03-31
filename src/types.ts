export interface Article {
  title: string;
  link: string;
  pubDate: string;
  source: string;
  riskCategory: string;
}

export interface SearchResult extends Article {
  id: string;
}
