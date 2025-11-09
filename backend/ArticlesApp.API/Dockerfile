FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 5001

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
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

# Create uploads directory
RUN mkdir -p /app/wwwroot/uploads

ENTRYPOINT ["dotnet", "ArticlesApp.API.dll"]
