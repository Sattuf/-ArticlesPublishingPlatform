FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS base
WORKDIR /app
EXPOSE 5001

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY ["ArticlesApp.API.csproj", "./"]
RUN dotnet restore "ArticlesApp.API.csproj"
COPY . .
RUN dotnet build "ArticlesApp.API.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "ArticlesApp.API.csproj" -c Release -o /app/publish

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .

# curl, docker compose sağlık kontrolü tarafından kullanılır
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

# Yüklemeler klasörünü oluştur
RUN mkdir -p /app/wwwroot/uploads

ENTRYPOINT ["dotnet", "ArticlesApp.API.dll"]
