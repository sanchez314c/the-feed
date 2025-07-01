/**
 * @deprecated UNUSED — This file is part of the disconnected service layer.
 * AI ranking is handled inline by rankWithAI() in src/main/realDataHandlers.ts.
 * Retained as reference for the planned refactor. NOT imported or instantiated.
 */
import axios, { AxiosInstance } from 'axios';
import { logger } from '../utils/logger';
import { truncateText, delay } from '../utils/helpers';
import { ArxivPaper, NewsArticle, YouTubeVideo, BlogPost } from '../types';

type ContentItem = ArxivPaper | NewsArticle | YouTubeVideo | BlogPost;

interface ProcessedContent {
  categories: string[];
  importance_score: number;
  keywords: string[];
  summary: string;
}

interface ZAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ZAIResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export class ClaudeProcessor {
  private client: AxiosInstance;
  private model: string;
  private apiKey?: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.ZAI_API_KEY;
    this.baseUrl = process.env.ZAI_BASE_URL || 'https://api.z.ai/api/coding/paas/v4';
    this.model = process.env.ZAI_MODEL || 'zai-coding-plan/glm-4.6';

    if (!this.apiKey) {
      logger.warn('ZAI_API_KEY not found - AI processing will be disabled');
    }

    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 60000,
      headers: {
        'Content-Type': 'application/json',
        // Only include Authorization header when key is present
        ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
      },
    });

    logger.info(`🤖 AI Processor initialized with Z.AI (model: ${this.model})`);
  }

  private async callZAI(
    messages: ZAIMessage[],
    maxTokens: number = 800,
    temperature: number = 0.2
  ): Promise<string> {
    if (!this.apiKey) {
      throw new Error('ZAI_API_KEY not configured');
    }

    try {
      const response = await this.client.post<ZAIResponse>('/chat/completions', {
        model: this.model,
        messages,
        max_tokens: maxTokens,
        temperature,
      });

      const content = response.data?.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error('No content in Z.AI response');
      }

      return content.trim();
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 429) {
        logger.warn('Z.AI rate limit exceeded - waiting before retry');
        await delay(10000);
        throw error;
      }
      logger.error('Z.AI API error:', error instanceof Error ? error.message : error);
      throw error;
    }
  }

  async generateSummary(text: string, maxLength = 150): Promise<string> {
    if (!this.apiKey || !text) {
      return truncateText(text, maxLength);
    }

    const messages: ZAIMessage[] = [
      {
        role: 'system',
        content: 'You are a helpful AI assistant that summarizes text concisely and accurately.',
      },
      {
        role: 'user',
        content: `Please provide a concise summary of the following text. The summary should be under ${maxLength} characters, capture the main points, and be written in a clear, engaging style.

Text to summarize:
${text}`,
      },
    ];

    try {
      const summary = await this.callZAI(messages, Math.ceil(maxLength / 2), 0.2);
      return truncateText(summary, maxLength);
    } catch (error) {
      logger.error('Error generating summary with Z.AI:', error);
      return truncateText(text, maxLength);
    }
  }

  async categorizeContent(item: ContentItem): Promise<ContentItem & ProcessedContent> {
    if (!this.apiKey) {
      return this.getFallbackProcessing(item);
    }

    const title = item.title || '';
    const contentToAnalyze = this.getContentForAnalysis(item);

    const messages: ZAIMessage[] = [
      {
        role: 'system',
        content:
          'You are an expert AI researcher and analyst. Provide structured analysis in valid JSON format only.',
      },
      {
        role: 'user',
        content: `Analyze this AI-related content:
Title: ${title}
Content: ${contentToAnalyze.substring(0, 4000)}

Provide your analysis in a VALID JSON format with the following fields:
1. "categories": A list of 1-3 relevant topic categories from this specific list: [Research, Applications, Business, Ethics, Policy, Tools, Tutorials, Hardware, Theory, Community].
2. "importance_score": An integer from 1 (low) to 10 (high) assessing relevance for someone tracking general AI developments. Consider novelty, impact, and breadth of interest.
3. "keywords": A list of 3-5 relevant keywords or keyphrases (can include named entities like 'GPT-4', 'TensorFlow').
4. "suggested_short_summary": A very concise one-sentence summary (max 100 characters).

JSON response should look like:
{
  "categories": ["Research", "Applications"],
  "importance_score": 8,
  "keywords": ["transformer architecture", "large language models", "AI ethics"],
  "suggested_short_summary": "A new paper explores transformer efficiency."
}`,
      },
    ];

    try {
      const response = await this.callZAI(messages, 800, 0.1);
      const analysis = this.parseResponse(response);

      return {
        ...item,
        categories: analysis.categories,
        importance_score: analysis.importance_score,
        keywords: analysis.keywords,
        summary: analysis.summary || (await this.generateSummary(contentToAnalyze, 150)),
      };
    } catch (error) {
      logger.error('Error categorizing content with Z.AI:', error);
      return this.getFallbackProcessing(item);
    }
  }

  async batchProcess(items: ContentItem[]): Promise<(ContentItem & ProcessedContent)[]> {
    const processed: (ContentItem & ProcessedContent)[] = [];
    const batchSize = 5;

    logger.info(`🤖 Processing ${items.length} items with Z.AI...`);

    for (let i = 0; i < items.length; i += batchSize) {
      const batch = items.slice(i, i + batchSize);
      const batchPromises = batch.map(async (item, index) => {
        try {
          await delay(index * 1000);
          return await this.categorizeContent(item);
        } catch (error) {
          logger.error(`Error processing item ${i + index}:`, error);
          return this.getFallbackProcessing(item);
        }
      });

      try {
        const batchResults = await Promise.all(batchPromises);
        processed.push(...batchResults);

        if (i + batchSize < items.length) {
          await delay(2000);
        }
      } catch (error) {
        logger.error('Error in batch processing:', error);
        const fallbackResults = batch.map((item) => this.getFallbackProcessing(item));
        processed.push(...fallbackResults);
      }
    }

    logger.info(`✅ Completed processing ${processed.length} items`);
    return processed;
  }

  private getContentForAnalysis(item: ContentItem): string {
    switch (item.type) {
      case 'paper': {
        const paper = item as ArxivPaper;
        return paper.abstract || paper.title;
      }
      case 'news': {
        const news = item as NewsArticle;
        return news.full_text_content || news.description || news.title;
      }
      case 'video': {
        const video = item as YouTubeVideo;
        return video.description || video.title;
      }
      case 'blog': {
        const blog = item as BlogPost;
        return blog.full_text_content || blog.description || blog.title;
      }
      default: {
        const generic = item as { title?: string };
        return generic.title || '';
      }
    }
  }

  private parseResponse(response: string): ProcessedContent {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      return {
        categories: this.validateCategories(parsed.categories || []),
        importance_score: this.validateImportanceScore(parsed.importance_score || 5),
        keywords: this.validateKeywords(parsed.keywords || []),
        summary: parsed.suggested_short_summary || '',
      };
    } catch (error) {
      logger.error('Error parsing Z.AI response:', error);
      return this.getDefaultProcessing();
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private validateCategories(categories: any[]): string[] {
    const validCategories = [
      'Research',
      'Applications',
      'Business',
      'Ethics',
      'Policy',
      'Tools',
      'Tutorials',
      'Hardware',
      'Theory',
      'Community',
    ];

    if (!Array.isArray(categories)) {
      return ['Applications'];
    }

    const filtered = categories
      .filter((cat) => typeof cat === 'string' && validCategories.includes(cat))
      .slice(0, 3);

    return filtered.length > 0 ? filtered : ['Applications'];
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private validateImportanceScore(score: any): number {
    const numScore = parseInt(score);
    if (isNaN(numScore) || numScore < 1 || numScore > 10) {
      return 5;
    }
    return numScore;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private validateKeywords(keywords: any[]): string[] {
    if (!Array.isArray(keywords)) {
      return ['artificial intelligence', 'technology'];
    }

    return keywords
      .filter((kw) => typeof kw === 'string' && kw.trim().length > 0)
      .map((kw) => kw.trim().toLowerCase())
      .slice(0, 5);
  }

  private getFallbackProcessing(item: ContentItem): ContentItem & ProcessedContent {
    return {
      ...item,
      ...this.getDefaultProcessing(),
      summary: this.extractFallbackSummary(item),
    };
  }

  private getDefaultProcessing(): ProcessedContent {
    return {
      categories: ['Applications'],
      importance_score: 5,
      keywords: ['artificial intelligence', 'technology'],
      summary: '',
    };
  }

  private extractFallbackSummary(item: ContentItem): string {
    const content = this.getContentForAnalysis(item);
    return truncateText(content, 150);
  }
}
