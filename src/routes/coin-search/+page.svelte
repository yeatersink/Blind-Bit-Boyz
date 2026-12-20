<script lang="ts">
	import { L } from '$lib/i18n/preferences.svelte';

    import { goto } from '$app/navigation';
    import { request, gql } from 'graphql-request';
    import { writable } from 'svelte/store';
    import { onMount } from 'svelte';
    import { derived } from 'svelte/store';
    import { fade } from 'svelte/transition';  

      interface ExpandedTopics {
    token: boolean;
    dataprovider: boolean;
    technicalanalysis: boolean;

  }

  interface Topic {
    title: string;
    content: string[];
    key: keyof ExpandedTopics;
  }

  let expandedTopics: ExpandedTopics = {
    token: false,
    dataprovider: false,
    technicalanalysis: false
  };

  const topics: Topic[] = [
    {
      title: "What is a Token?",
      content: [
        "In the context of cryptocurrency, tokens are digital assets created and managed on a blockchain. They can represent a variety of assets or utilities and possess distinct characteristics. Here's a detailed description:"
        // ... (rest of the content remains the same)

      ],
      key: "token"
    },
    {
      title: "How to Research A Token",
      content: [
        "To effectively research cryptocurrencies using platforms like Dex Screener, DexTools, CoinMarketCap, and CoinGecko, you can follow these steps:",
        "Dex Screener and DexTools",
        "These platforms focus on decentralized exchanges (DEXs), providing real-time data and insights.",
        "Key Features:"

        // ... (rest of the content)
      ],
      key: "dataprovider"
    },
    {
      title: "What is Technical Analysis?",
      content: [
        "Technical Analysis (TA) is a method used to evaluate and predict future price movements of assets like cryptocurrencies through the study of past market data, primarily price and volume. Unlike fundamental analysis, which assesses the intrinsic value of an asset, TA focuses on identifying patterns and trends in market behavior.",
        "How is Technical Analysis Done?",
        // ... (rest of the content)
      ],
      key: "technicalanalysis"
    }
  ];


// Video Element Variables 

  let videoElement: HTMLVideoElement;
  let isPlaying = $state(false);

  function togglePlay() {
    if (videoElement) {
      if (videoElement.paused) {
        videoElement.play();
      } else {
        videoElement.pause();
      }
    }
  }

  function fastForward() {
    if (videoElement) {
      videoElement.currentTime += 10; // Fast forward 10 seconds
    }
  }

  function rewind() {
    if (videoElement) {
      videoElement.currentTime -= 10; // Rewind 10 seconds
    }
  }

  onMount(() => {
    if (videoElement) {
      videoElement.addEventListener('play', () => {
        isPlaying = true;
      });

      videoElement.addEventListener('pause', () => {
        isPlaying = false;
      });
    }
  });


    // Here 
    
    //The query string
    let query = $state('');
    // Used to track the status of the search
    let status: 'loading' | 'done' | 'error' | undefined = $state(undefined);
    //The options for sorting the results
    let sortingOptions: Array<{ name: string; value: string }> = [
        { name: 'Name Ascending', value: 'name-asc' },
        { name: 'Name Descending', value: 'name-desc' },
        { name: 'Price Ascending', value: 'price-asc' },
        { name: 'Price Descending', value: 'price-desc' },
        { name: 'Symbol Ascending', value: 'symbol-asc' },
        { name: 'Symbol Descending', value: 'symbol-desc' }
    ];
    //The current sorting option
    let currentSortingOption: string = $state(sortingOptions[0].value);
    let sortingDirection: 'asc' | 'desc' = $state('asc');
let currentSearchType: 'token'|'pair'|'both'|undefined = $state(undefined);

    //The type of the results
    type resultType = {
        name: string;
        symbol: string;
        address: string;
url: string;
        price: number;
        chainId?: string;
        pairedToken?: {
            pairAddress: string;
            name: string;
            symbol: string;
            address: string;
        };
    };
    let results: Array<resultType> = $state([]);
    let prices: { [key: string]: { price: string; name: string } } = {};
    let dataProvidersList: {
[key: string]: {
        name: string;
        searchType:'token'|'pair'|'both'
    }} = {
        dexscreener:{ name: 'Dex Screener', searchType:'pair' },
        pulse:{ name: 'Pulsechain', searchType:'both'}
    };
    let currentDataProvider: string = $state(Object.keys(dataProvidersList)[0]);
    let blockchainList = [{ name: 'Pulse Chain', value: 'pls' }];
    let currentBlockchain: string = $state(blockchainList[0].value);

    async function searchCryptocurrencies() {
        status = 'loading';
        results = [];
        if (currentDataProvider == 'dexscreener') {
            searchDexscreener();
        } else if (currentDataProvider == 'pulse') {
            searchPulseChain();
        }
    }

    async function searchDexscreener() {
        let data: any;
        //Checks if the user entered a contract address
        if (query.startsWith('0x') && query.length == 42) {
            const response = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${query}`);
            data = await response.json();
        } else {
            const response = await fetch(
                `https://api.dexscreener.com/latest/dex/search?q=${currentBlockchain}/${query}`
            );
            data = await response.json();
        }
        for (let item of data.pairs) {
            results.push({
                name: item.baseToken.name,
                symbol: item.baseToken.symbol,
                address: item.baseToken.address,
                url: `${item.baseToken.address}?dataProvider=${currentDataProvider}&chainId=${item.chainId}&pairAddress=${item.pairAddress}`,
                price: item.priceUsd,
                chainId: item.chainId,
                pairedToken: {
                    pairAddress: item.pairAddress,
                    name: item.quoteToken.name,
                    symbol: item.quoteToken.symbol,
                    address: item.quoteToken.address
                }
            });
        }
        status = 'done';
        sortResults();
    }

    async function searchPulseChain() {
        let data: any;
        const endPoint = 'https://graph.pulsechain.com/subgraphs/name/pulsechain/pulsex';
        let gqlQuery = gql``;
        let variables: { [key: string]: string } = {};
        if (currentSearchType=='token') {
        if (query.startsWith('0x') && query.length == 42) {
            gqlQuery = gql`
                query GetToken($address: String!) {
                    token(id: $address) {
                        id
                        name
                        symbol
                        derivedUSD
                    }
                }
            `;
            variables = {
                address: query
            };
        } else {
            gqlQuery = gql`
                query GetTokens($name: String!, $symbol: String!) {
                    tokens(
                        where: { or: [{ name_contains_nocase: $name }, { symbol_contains_nocase: $symbol }] }
                    ) {
                        id
                        name
                        symbol
                        derivedUSD
                    }
                }
            `;
            variables = {
                name: query,
                symbol: query
            };
        }
        try {
            data = await request(endPoint, gqlQuery, variables);

            if (data.token) {
                results = [
                    {
                        name: data.token.name,
                        symbol: data.token.symbol,
                        address: data.token.id,
                        url: `${data.token.id}?dataProvider=${currentDataProvider}`,
                        price: data.token.derivedUSD
                    }
                ];
            } else {
                results = data.tokens.map((token: any) => ({
                    name: token.name,
                    symbol: token.symbol,
                    address: token.id,
url: `${token.id}?dataProvider=${currentDataProvider}`,
                    price: token.derivedUSD
                }));
            }
            status = 'done';
            sortResults();
        } catch (error) {
            console.error(error);
            status = 'error';
        }
    } else if(currentSearchType=='pair') {
        if (query.startsWith('0x') && query.length == 42) {
            gqlQuery = gql`
                query GetPair($address: String!) {
                    pair(id: $address) {
                        id
                        name
token0{derivedUSD}
token0{symbol}
token1{symbol}
                    }
                }
            `;
            variables = {
                address: query
            };
        } else {
            gqlQuery = gql`
                query GetPairs($name: String!) {
                    pairs(
                        where: { name_contains_nocase: $name }
                    ) {
                        id
                        name
token0{derivedUSD}
token0{symbol}
token1{symbol}
                    }
                }
            `;
            variables = {
                name: query,
            };
        }
        try {
            data = await request(endPoint, gqlQuery, variables);

            if (data.pair) {
                results = [
                    {
                        name: data.pair.name,
                        symbol: data.pair.token0.symbol + '/' + data.pair.token1.symbol,
                        address: data.pair.id,
                        url: `${data.pair.id}?dataProvider=${currentDataProvider}`,
                        price: data.pair.token0.derivedUSD
                    }
                ];
            } else {
                results = data.pairs.map((pair: any) => ({
                    name: pair.name,
                    symbol: pair.token0.symbol + '/' + pair.token1.symbol,
                    address: pair.id,
url: `${pair.id}?dataProvider=${currentDataProvider}`,
                    price: pair.token0.derivedUSD
                }));
            }
            status = 'done';
            sortResults();
        } catch (error) {
            console.error(error);
            status = 'error';
        }
    }
    }

    function resultHref(result: resultType): string {
        const chain = result.chainId || (currentDataProvider === 'pulse' ? 'pulse' : currentBlockchain);
        if (result.pairedToken?.pairAddress) {
            return `/pair/${result.pairedToken.pairAddress}?chain=${encodeURIComponent(chain)}`;
        }
        return `/token/${result.address}?chain=${encodeURIComponent(chain === 'pls' ? 'pulse' : chain)}`;
    }

    function sortResults() {
        if (results.length < 2) {
            return;
        }

        switch (currentSortingOption) {
            case 'name-asc': {
                results.sort((a, b) => {
                    return a.name.localeCompare(b.name);
                });
                break;
            }
            case 'name-desc': {
                results.sort((a, b) => {
                    return b.name.localeCompare(a.name);
                });
                break;
            }
            case 'price-asc': {
                results.sort((a, b) => {
                    if (a.price && b.price) {
                        return a.price - b.price;
                    }
                });
                break;
            }
            case 'price-desc': {
                results.sort((a, b) => {
                    if (a.price && b.price) {
                        return b.price - a.price;
                    }
                });
                break;
            }
            case 'symbol-asc': {
                results.sort((a, b) => {
                    return a.symbol.localeCompare(b.symbol);
                });
                break;
            }
            case 'symbol-desc': {
                results.sort((a, b) => {
                    return b.symbol.localeCompare(a.symbol);
                });
                break;
            }
        }
    }

</script>
    <svelte:head>
    <title>{L("Search for a Coin.")}</title>
</svelte:head>

<section>
    <h1>
      {L("Welcome to the Token Search and Analysis Page")}
    </h1>
    <nav aria-label={L("Contents")}>
      <h2>{L("Contents")}</h2>
      <ul>
        <li><a href="#introduction">{L("What is a token?")}</a></li>
        <li><a href="#how-to-provide">{L("How to do Research on a Token")}</a></li>
        <li><a href="#accessible-tools">{L("Token Search Tool")}</a></li>
      </ul>
    </nav>
  </section>
  
  <section id="introduction">
    <h2>{L("Introduction to Token Search and Analysis...")}</h2>
    <p>{L("This section will contain information about researching a token, and offer some insight on Technical Analysis.")}</p>
  </section>
  
  <div class="flex flex-col md:flex-row max-w-6xl mx-auto px-4 pt-20">
    <div class="md:w-1/2 mt-8 md:mt-0">
      <img
        src="best_bit_pool.png"
        alt={L("Image is of a bitcoin man, swimming in a pool of cash.")}
        class="w-full h-auto object-cover sticky top-20"
      />
    </div>
  </div>
  
<section>
    <section id="how-to-provide">
        <h2>{L("How to Search for a Token")}</h2>

        <p>{L("Here's a brief list of instructions on how to search for a token using this tool:")}</p>
        
        <ol>
            <li>{L("1. Connect Choose which data provider. You can currently choose DEX Screener, or Pulse X")} </li>
        
            <li>{L("2. Select if you want to search for a Token or a Pool.")}</li>
        
            <li>{L("3. Type the Name, tikker, or the contract address of the token you want to search for.")}</li>
        
            <li>{L("4. The results will load...It may take a few seconds, but they will eventually get there. You can click on the Token that you are looking for to get the data pertaining to that token.")}</li>
            <li>{L("5. Once the Results have populated, you can click on the Token that you are searching for to get the data pertaining to that token.")}</li>
        
        
        </ol>

<p style="margin-bottom: 0.50in;">{L("Make sure to do thorough research and understand the risks involved before purchasing a token! For more information, check out our video below:")}</p> 
    </section>
<div class="video-container">
    <video bind:this={videoElement}>
      <source src="test.MP4" type="video/mp4" />
      <track kind="captions" src="captions.VTT" srclang="en" label={L("English")} default />
      {L("Your browser does not support the video tag.")}
    </video>
  </div>
  
  <div class="controls">
    <button type="button" onclick={rewind}>{L("Rewind")}</button>
    <button type="button" onclick={togglePlay}>
      {#if isPlaying}
        {L("Pause")}
      {:else}
        {L("Play")}
      {/if}
    </button>
    <button type="button" onclick={fastForward}>{L("Fast forward")}</button>
  </div>
  
  <style>
    .video-container {
      width: min(36rem, 100%);
      margin: 0 auto;
      border: 1px solid var(--separator-strong);
      box-sizing: border-box;
    }
  
    video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      cursor: pointer;
      display: block;
    }
  
    .controls {
      display: flex;
      justify-content: center;
      margin-top: 20px;
    }
  
    button {
      min-height: 2.75rem;
      padding: 10px 20px;
      background-color: var(--accent-fill);
      color: var(--accent-fill-text);
      border: 2px solid var(--accent-fill);
      border-radius: var(--radius);
      cursor: pointer;
      margin: 0 5px;
      font-size: 1rem;
    }
  </style>
  
    </section>

<section>
    <section id="accessible-tools">
        <h2>{L("Token Search:")}</h2>

    <p >{L("We have been working diligently with developers to make sure that their sites and tools are accessible. As we work with them, we will share them here.As of right now, none are available. This is why we are attempting to build one here.")}</p>
    </section>
    <section>
        <h2>{L("Coin Search")}</h2>
        <form
            class="flex flex-col items-center gap-4 text-left"
            onsubmit={(event) => {
                event.preventDefault();
                searchCryptocurrencies();
            }}
        >
            <div class="flex flex-col items-center gap-2">
                <label for="provider">{L("Choose Your Data Provider")}</label>
                <select
                    id="provider"
                    class="rounded-md px-4 py-2"
                    bind:value={currentDataProvider}
                >
                    {#each Object.keys(dataProvidersList) as provider}
                        <option value={provider}>{L(dataProvidersList[provider].name)}</option>
                    {/each}
                </select>
            </div>
    
            <div class="flex flex-col items-center gap-2">
                <label for="blockchain">{L("Choose Which Block Chain You Want to Search")}</label>
                <select
                    id="blockchain"
                    class="rounded-md px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
                    bind:value={currentBlockchain}
                    disabled={currentDataProvider !== 'dexscreener'}
                >
                    {#each blockchainList as blockchain}
                        <option value={blockchain.value}>{L(blockchain.name)}</option>
                    {/each}
                </select>
            </div>
    
            <div class="flex flex-col items-center gap-2">
                <label for="searchtype">{L("What would you like to search for?")}</label>
                <select
                    id="searchtype"
                    class="rounded-md px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
                    bind:value={currentSearchType}
                    disabled={dataProvidersList[currentDataProvider]?.searchType !== 'both'}
                >
                    <option value="token">{L("Token")}</option>
                    <option value="pair">{L("Pair")}</option>
                </select>
            </div>
    
            <div class="flex flex-col items-center gap-2">
                <label for="search">{L("Search Cryptocurrencies")}</label>
                <div class="flex flex-col items-center">
                    <input
                        id="search"
                        class="rounded-md px-4 py-2"
                        type="search"
                        bind:value={query}
                        aria-describedby="search-help"
                    />
                    <p id="search-help">
                        {L("You can search by name, symbol, or contract address")}
                    </p>
                </div>
            </div>
            <button type="submit">{L("Search")}</button>
        </form>
    </section>
    
    <div class="p-6">
        <div role="status" aria-live="polite">
            {#if status == 'loading'}
                <p class="sr-only">{L("Loading...")}</p>
                <span class="fa-solid fa-spinner fa-spin" aria-hidden="true"></span>
            {:else if status == 'error'}
                <p class="text-red-500" role="alert">{L("An error occurred while fetching the data")}</p>
            {:else if status == 'done'}
                <h2>{L("Results: {v0}", { v0: L(results.length) })}</h2>
            {/if}
        </div>
    
        {#if status == 'done'}
            <section class="flex flex-col gap-4">
                {#if results.length > 0}
                    <div>
                        <label for="sorting">{L("Sort by:")}</label>
                        <select
                            id="sorting"
                            class="rounded-md px-4 py-2"
                            bind:value={currentSortingOption}
                            onchange={sortResults}
                        >
                            {#each sortingOptions as option}
                                <option value={option.value}>{L(option.name)}</option>
                            {/each}
                        </select>
                    </div>
                    <hr />
                    <ul class="flex flex-col gap-2 sm:grid sm:grid-cols-2 sm:gap-4">
                        {#each results as result}
                            <li>
                                <a href={resultHref(result)}>
                                    <h3 class="text-xl font-semibold">
                                        {result.name}: {result.price ? '$' + result.price : L('Price not available')}
                                    </h3>
                                </a>
                                <p>{L(result.symbol)}</p>
                                <div class="flex items-center justify-between">
                                    <p>{L(result.address)}</p>
                                    <button
                                        type="button"
                                        onclick={() => navigator.clipboard.writeText(result.address)}
                                        aria-label={L("Copy {v0} address", { v0: result.name })}
                                    ><span class="fa-solid fa-copy" aria-hidden="true"></span></button>
                                </div>
                            </li>
                        {/each}
                    </ul>
                {:else}
                    <p>{L("No results found")}</p>
                {/if}
            </section>
        {/if}
    </div>
</section>
